import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createAdmin, prisma, resetDatabase } from "./helpers";

// Staff actions take the user from the session; here it is always the test admin.
const staff = vi.hoisted(() => ({ user: null as null | { id: string; name: string } }));
vi.mock("@/lib/auth/guards", () => ({
  requireUser: async () => {
    if (!staff.user) throw new Error("not signed in");
    return staff.user;
  },
}));

const { createClientAction, updateClientAction } = await import("@/app/admin/clients/actions");
const { createTripAction } = await import("@/app/admin/trips/actions");

const idle = { status: "idle" as const, message: null, fieldErrors: {} };
const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [k, v] of Object.entries(fields)) data.set(k, v);
  return data;
};

describe("agency travellers in the admin (integration)", () => {
  beforeEach(async () => {
    await resetDatabase();
    const admin = await createAdmin();
    staff.user = { id: admin.id, name: admin.name };
  });

  afterAll(async () => {
    await resetDatabase();
    await prisma.$disconnect();
  });

  async function agency(status: "ACTIVE" | "ENDED" = "ACTIVE") {
    return prisma.agency.create({ data: { name: `Agency ${status} (demo)`, slug: `agency-${status.toLowerCase()}`, clientFacingName: "Agency", status } });
  }

  it("refuses marketing consent for an agency's traveller and never stores it", async () => {
    const a = await agency();
    const refused = await createClientAction(idle, form({ name: "T (demo)", email: "t@example.com", agencyId: a.id, marketingOptIn: "on" }));
    expect(refused.status).toBe("error");
    expect(refused.fieldErrors.marketingOptIn).toBeTruthy();
    expect(await prisma.client.count()).toBe(0);

    const ok = await createClientAction(idle, form({ name: "T (demo)", email: "t@example.com", agencyId: a.id }));
    expect(ok.status).toBe("success");
    expect(await prisma.client.findUniqueOrThrow({ where: { email: "t@example.com" } })).toMatchObject({ ownerChannel: "AGENCY", agencyId: a.id, marketingOptIn: false });

    const direct = await createClientAction(idle, form({ name: "D (demo)", email: "d@example.com", marketingOptIn: "on" }));
    expect(direct.status).toBe("success");
    expect(await prisma.client.findUniqueOrThrow({ where: { email: "d@example.com" } })).toMatchObject({ ownerChannel: "DIRECT", agencyId: null, marketingOptIn: true });
  });

  it("refuses an ended agency for a new traveller, but keeps an existing one on save", async () => {
    const ended = await agency("ENDED");
    const refused = await createClientAction(idle, form({ name: "T (demo)", email: "t@example.com", agencyId: ended.id }));
    expect(refused.fieldErrors.agencyId).toBeTruthy();

    const kept = await prisma.client.create({ data: { name: "K (demo)", email: "k@example.com", ownerChannel: "AGENCY", agencyId: ended.id } });
    const saved = await updateClientAction(kept.id, idle, form({ name: "K renamed (demo)", email: "k@example.com", agencyId: ended.id }));
    expect(saved.status).toBe("success");
  });

  it("trips belong to the traveller's agency, and follow the traveller if staff move them", async () => {
    const a = await agency();
    const client = await prisma.client.create({ data: { name: "T (demo)", email: "t@example.com", ownerChannel: "AGENCY", agencyId: a.id } });
    const created = await createTripAction(idle, form({ clientId: client.id, name: "Kochi week", startDate: "2027-05-01", endDate: "2027-05-07", travellers: "1" }));
    expect(created.status).toBe("success");
    const trip = await prisma.trip.findFirstOrThrow({ where: { clientId: client.id } });
    expect(trip.agencyId).toBe(a.id);

    await updateClientAction(client.id, idle, form({ name: "T (demo)", email: "t@example.com", agencyId: "" }));
    expect((await prisma.trip.findUniqueOrThrow({ where: { id: trip.id } })).agencyId).toBeNull();
    expect(await prisma.client.findUniqueOrThrow({ where: { id: client.id } })).toMatchObject({ ownerChannel: "DIRECT", agencyId: null });
  });
});
