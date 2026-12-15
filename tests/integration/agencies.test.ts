import { pageRequest } from "@/domain/shared/pagination";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createAdmin, prisma, resetDatabase, utcDay } from "./helpers";

// Invitation emails are captured rather than written to .mail.log, so tests can follow the link.
const mail = vi.hoisted(() => ({ invites: [] as { to: string; link: string; reset: boolean }[], returns: [] as { to: string }[] }));
vi.mock("@/lib/services/notifications", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/services/notifications")>()),
  sendAgencyInvite: async (i: { to: string; link: string; reset: boolean }) => void mail.invites.push(i),
  sendAgencyReturnClientNotice: async (i: { to: string }) => void mail.returns.push(i),
  sendStaffWebsiteRequestNotice: async () => undefined,
}));

// The agency session is whatever `signedIn` holds; everything else in the guard is real.
const session = vi.hoisted(() => ({ agency: null as null | { agencyUserId: string; issuedAt: number } }));
vi.mock("@/lib/auth/session", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/auth/session")>()),
  readAgencySession: async () => session.agency,
}));

const agencies = await import("@/lib/services/agencies");
const { agencyScope } = await import("@/lib/services/agency-scope");
const { getCurrentAgencyUser, requireAgencyUser, requireAgencyOwner } = await import("@/lib/auth/guards");
const { recordWebsiteRequest } = await import("@/lib/services/website-requests");

const tokenOf = (link: string) => link.split("/").pop()!;
const nowSeconds = () => Math.floor(Date.now() / 1000) + 1;

async function staff() {
  const admin = await createAdmin();
  return { id: admin.id, name: admin.name };
}

/** An agency with an owner who has accepted the invite and the agreement. */
async function activeAgency(name: string, email: string) {
  const s = await staff().catch(async () => {
    const u = await prisma.user.findFirstOrThrow();
    return { id: u.id, name: u.name };
  });
  const agency = await agencies.createAgency(
    { name, tradingName: null, clientFacingName: null, abtaNumber: null, website: null, country: "GB", replyToEmail: null, notes: null },
    s,
  );
  await agencies.inviteAgencyUser({ agencyId: agency.id, name: `${name} owner`, email, role: "OWNER" }, { kind: "staff", user: s });
  const owner = await agencies.acceptInvite(tokenOf(mail.invites.at(-1)!.link), "a-long-password-1");
  session.agency = { agencyUserId: owner.id, issuedAt: nowSeconds() };
  await agencies.acceptAgreement((await requireAgencyUser({ allowBeforeAgreement: true }))!);
  return { agency, owner, staff: s };
}

describe("agencies (integration)", () => {
  beforeEach(async () => {
    await resetDatabase();
    mail.invites.length = 0;
    mail.returns.length = 0;
    session.agency = null;
  });

  afterAll(async () => {
    await resetDatabase();
    await prisma.$disconnect();
  });

  it("onboards an agency from a partner request: invite, password, agreement, active", async () => {
    const s = await staff();
    const enquiry = await prisma.agencyEnquiry.create({
      data: { agencyName: "Lantern Travel (demo)", contactName: "Ada Bell", email: "ada@lantern.test", clientVolume: "1-10 a year", status: "QUALIFIED", consentAt: new Date() },
    });
    const draft = (await agencies.agencyDraftFromEnquiry(enquiry.id))!;
    const agency = await agencies.createAgency(
      { enquiryId: enquiry.id, name: draft.name, tradingName: null, clientFacingName: null, abtaNumber: null, website: null, country: "GB", replyToEmail: null, notes: null },
      s,
    );
    expect(agency.status).toBe("ONBOARDING");
    expect((await prisma.agencyEnquiry.findUniqueOrThrow({ where: { id: enquiry.id } })).status).toBe("CONVERTED");
    await expect(agencies.createAgency({ ...draft, enquiryId: enquiry.id, tradingName: null, clientFacingName: null, country: "GB", replyToEmail: null, notes: null }, s)).rejects.toThrow(/already exists/);

    await agencies.inviteAgencyUser({ agencyId: agency.id, name: "Ada Bell", email: "ADA@lantern.test", role: "OWNER" }, { kind: "staff", user: s });
    const invite = mail.invites[0]!;
    expect(invite.to).toBe("ada@lantern.test");
    const token = tokenOf(invite.link);
    const stored = await prisma.agencyUser.findUniqueOrThrow({ where: { email: "ada@lantern.test" } });
    expect(stored.inviteTokenHash).not.toBe(token);

    // Before the password is set there is no way in.
    expect(await agencies.verifyAgencySignIn("ada@lantern.test", "anything-at-all")).toBeNull();
    const owner = await agencies.acceptInvite(token, "a-long-password-1");
    await expect(agencies.acceptInvite(token, "a-long-password-2")).rejects.toThrow(/expired or has already been used/);
    expect(await agencies.verifyAgencySignIn("ada@lantern.test", "wrong-password")).toBeNull();
    expect(await agencies.verifyAgencySignIn("ada@lantern.test", "a-long-password-1")).toEqual({ id: owner.id });

    session.agency = { agencyUserId: owner.id, issuedAt: nowSeconds() };
    const before = (await getCurrentAgencyUser())!;
    expect(before.agreementAccepted).toBe(false);
    await expect(requireAgencyUser()).rejects.toThrow(/accept the agency agreement/);
    await agencies.acceptAgreement(before);
    expect((await prisma.agency.findUniqueOrThrow({ where: { id: agency.id } })).status).toBe("ACTIVE");
    const actions = await prisma.activityLog.findMany({ where: { entityId: { in: [agency.id, owner.id] } }, select: { action: true } });
    expect(actions.map((a) => a.action)).toEqual(
      expect.arrayContaining(["agency.created", "agency_user.invited", "agency_user.activated", "agency_user.signed_in", "agency.agreement_accepted"]),
    );
  });

  it("rejects expired invite links and does not reveal another agency's people", async () => {
    const { agency, staff: s } = await activeAgency("Harbour (demo)", "owner@harbour.test");
    await agencies.inviteAgencyUser({ agencyId: agency.id, name: "Late Agent", email: "late@harbour.test", role: "AGENT" }, { kind: "staff", user: s });
    await prisma.agencyUser.update({ where: { email: "late@harbour.test" }, data: { inviteExpiresAt: new Date(Date.now() - 1000) } });
    expect(await agencies.findInvite(tokenOf(mail.invites.at(-1)!.link))).toBeNull();
    expect(await agencies.findInvite("not-a-token")).toBeNull();

    const other = await agencies.createAgency({ name: "Other (demo)", tradingName: null, clientFacingName: null, abtaNumber: null, website: null, country: "GB", replyToEmail: null, notes: null }, s);
    await expect(
      agencies.inviteAgencyUser({ agencyId: other.id, name: "Poach", email: "owner@harbour.test", role: "OWNER" }, { kind: "staff", user: s }),
    ).rejects.toThrow(/cannot be invited/);
  });

  it("guards: deactivation, a password reset, and a paused agency all sign people out", async () => {
    const { agency, owner, staff: s } = await activeAgency("Harbour (demo)", "owner@harbour.test");
    expect(await getCurrentAgencyUser()).not.toBeNull();

    // A session issued before the password changed is no longer good.
    session.agency = { agencyUserId: owner.id, issuedAt: nowSeconds() - 3600 };
    expect(await getCurrentAgencyUser()).toBeNull();
    session.agency = { agencyUserId: owner.id, issuedAt: nowSeconds() };

    await agencies.setAgencyStatus(agency.id, "PAUSED", s);
    expect(await getCurrentAgencyUser()).toBeNull();
    expect(await agencies.verifyAgencySignIn("owner@harbour.test", "a-long-password-1")).toBeNull();
    await expect(agencies.setAgencyStatus(agency.id, "ONBOARDING", s)).rejects.toThrow(/cannot go from/);
    await agencies.setAgencyStatus(agency.id, "ACTIVE", s);
    expect(await getCurrentAgencyUser()).not.toBeNull();

    await prisma.agencyUser.update({ where: { id: owner.id }, data: { status: "INACTIVE" } });
    expect(await getCurrentAgencyUser()).toBeNull();
    session.agency = null;
    await expect(requireAgencyUser()).rejects.toThrow();
  });

  it("team: an owner invites and deactivates agents, never owners, themself or another agency's people", async () => {
    const { agency, owner } = await activeAgency("Harbour (demo)", "owner@harbour.test");
    const me = await requireAgencyOwner();
    await expect(
      agencies.inviteAgencyUser({ agencyId: agency.id, name: "Second Owner", email: "o2@harbour.test", role: "OWNER" }, { kind: "agency", user: me }),
    ).rejects.toThrow(/Owners can invite agents/);
    const agent = await agencies.inviteAgencyUser({ agencyId: agency.id, name: "Agent", email: "agent@harbour.test", role: "AGENT" }, { kind: "agency", user: me });
    await expect(agencies.setAgencyUserStatus({ agencyUserId: owner.id, active: false }, { kind: "agency", user: me })).rejects.toThrow(/yourself/);
    await agencies.setAgencyUserStatus({ agencyUserId: agent.id, active: false }, { kind: "agency", user: me });
    expect((await prisma.agencyUser.findUniqueOrThrow({ where: { id: agent.id } })).status).toBe("INACTIVE");

    // Deactivating voided the agent's open link; reactivating needs a new one.
    const voided = tokenOf(mail.invites.at(-1)!.link);
    await agencies.setAgencyUserStatus({ agencyUserId: agent.id, active: true }, { kind: "agency", user: me });
    await expect(agencies.acceptInvite(voided, "another-long-password")).rejects.toThrow(/expired or has already been used/);
    await agencies.inviteAgencyUser({ agencyId: agency.id, name: "Agent", email: "agent@harbour.test", role: "AGENT" }, { kind: "agency", user: me });
    await agencies.acceptInvite(tokenOf(mail.invites.at(-1)!.link), "another-long-password");

    // An agent cannot manage the team.
    session.agency = { agencyUserId: agent.id, issuedAt: nowSeconds() };
    await expect(requireAgencyOwner()).rejects.toThrow(/Only the agency's owner/);

    // Staff cannot remove the last active owner.
    const s = { id: (await prisma.user.findFirstOrThrow()).id, name: "Staff" };
    await expect(agencies.setAgencyUserStatus({ agencyUserId: owner.id, active: false }, { kind: "staff", user: s })).rejects.toThrow(/at least one active owner/);
  });

  it("tenancy: agency B sees nothing of agency A, even with A's ids", async () => {
    const a = await activeAgency("Agency A (demo)", "owner@a.test");
    const aUser = await requireAgencyOwner();
    const aClient = await prisma.client.create({ data: { name: "A traveller (demo)", email: "a-trav@example.com", ownerChannel: "AGENCY", agencyId: a.agency.id } });
    const aTrip = await prisma.trip.create({
      data: { clientId: aClient.id, agencyId: a.agency.id, name: "A trip", startDate: utcDay("2027-05-01"), endDate: utcDay("2027-05-07"), itinerary: { create: {} } },
    });
    const direct = await prisma.client.create({ data: { name: "Direct (demo)", email: "direct@example.com" } });

    await activeAgency("Agency B (demo)", "owner@b.test");
    const bUser = await requireAgencyOwner();
    const b = agencyScope(bUser);

    expect(await b.clients()).toEqual([]);
    expect(await b.trips()).toEqual([]);
    // Paging (ACX.6) narrows within the agency, never widens past it.
    expect(await b.clients(pageRequest("1"))).toEqual([]);
    expect(await b.trips(pageRequest("1"))).toEqual([]);
    await expect(b.client(aClient.id)).rejects.toThrow(/not found|could not be found/i);
    await expect(b.client(direct.id)).rejects.toThrow(/not found|could not be found/i);
    await expect(b.trip(aTrip.id)).rejects.toThrow(/not found|could not be found/i);
    expect((await b.team()).map((m) => m.email)).toEqual(["owner@b.test"]);
    await expect(agencies.setAgencyUserStatus({ agencyUserId: aUser.id, active: false }, { kind: "agency", user: bUser })).rejects.toThrow(/not found|could not be found/i);
    await expect(
      agencies.inviteAgencyUser({ agencyId: a.agency.id, name: "Spy", email: "spy@b.test", role: "AGENT" }, { kind: "agency", user: bUser }),
    ).rejects.toThrow(/not found|could not be found/i);

    // And A sees its own, with no internal fields.
    const aClients = await agencyScope(aUser).clients();
    expect(aClients.map((c) => c.id)).toEqual([aClient.id]);
    expect((await agencyScope(aUser).trips(pageRequest("1"))).map((t) => t.id)).toEqual([aTrip.id]);
    expect(await agencyScope(aUser).trips(pageRequest("2", 1))).toEqual([]);
    expect(Object.keys(aClients[0]!)).not.toEqual(expect.arrayContaining(["generalPreferences", "relationshipManagerId", "marketingOptIn", "passwordHash"]));
  });

  it("branding: only an owner, only readable colours", async () => {
    await activeAgency("Harbour (demo)", "owner@harbour.test");
    const me = await requireAgencyOwner();
    await expect(
      agencies.updateBranding({ brandingMode: "OWN_BRAND", clientFacingName: "Harbour", brandColour: "#FFE066", replyToEmail: null }, { kind: "agency", user: me }),
    ).rejects.toThrow(/too light/);
    await agencies.updateBranding({ brandingMode: "OWN_BRAND", clientFacingName: "Harbour", brandColour: "#1F4E5A", replyToEmail: null }, { kind: "agency", user: me });
    expect(await prisma.agency.findUniqueOrThrow({ where: { id: me.agency.id }, select: { brandingMode: true, brandColour: true } })).toEqual({ brandingMode: "OWN_BRAND", brandColour: "#1F4E5A" });
    // The database refuses a malformed colour even if a caller skips the service.
    await expect(prisma.agency.update({ where: { id: me.agency.id }, data: { brandColour: "red" } })).rejects.toThrow();
  });

  it("channel protection is enforced by the database", async () => {
    const { agency } = await activeAgency("Harbour (demo)", "owner@harbour.test");
    await expect(prisma.client.create({ data: { name: "X", email: "x@example.com", ownerChannel: "AGENCY" } })).rejects.toThrow();
    await expect(prisma.client.create({ data: { name: "Y", email: "y@example.com", agencyId: agency.id } })).rejects.toThrow();
    await expect(
      prisma.client.create({ data: { name: "Z", email: "z@example.com", ownerChannel: "AGENCY", agencyId: agency.id, marketingOptIn: true } }),
    ).rejects.toThrow();
    await expect(prisma.client.create({ data: { name: "D", email: "d@example.com", marketingOptIn: true } })).resolves.toBeTruthy();
  });

  it("routes an agency's traveller who contacts us directly back to the agency (AC3.9)", async () => {
    const { agency } = await activeAgency("Harbour (demo)", "owner@harbour.test");
    const traveller = await prisma.client.create({ data: { name: "Back Again (demo)", email: "back@example.com", ownerChannel: "AGENCY", agencyId: agency.id } });
    const request = { name: "Back Again", email: "back@example.com", phone: null, country: "United Kingdom", callTime: "Morning", health: true, wellness: false, culture: false, message: null, consent: "on" as const, website: undefined };
    const result = await recordWebsiteRequest(request as never);
    expect(result).toMatchObject({ clientId: traveller.id, newClient: false });
    expect(mail.returns).toEqual([expect.objectContaining({ to: "owner@harbour.test" })]);
    const client = await prisma.client.findUniqueOrThrow({ where: { id: traveller.id } });
    expect(client).toMatchObject({ ownerChannel: "AGENCY", agencyId: agency.id, marketingOptIn: false });
    expect(await prisma.activityLog.count({ where: { entityId: traveller.id, action: "client.agency_client_contacted_us" } })).toBe(1);

    // A new website lead is a direct client.
    const fresh = await recordWebsiteRequest({ ...request, email: "new@example.com" } as never);
    expect(await prisma.client.findUniqueOrThrow({ where: { id: fresh.clientId } })).toMatchObject({ ownerChannel: "DIRECT", agencyId: null });
    expect(mail.returns).toHaveLength(1);
  });

});
