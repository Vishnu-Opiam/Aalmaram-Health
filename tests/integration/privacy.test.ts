import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn, revalidateTag: vi.fn(), revalidatePath: vi.fn() }));
vi.mock("next/server", async (orig) => ({ ...(await orig<typeof import("next/server")>()), after: (fn: () => unknown) => void fn() }));

import { prisma } from "@/lib/db";
import { getObject, newStorageKey, putObject } from "@/lib/storage";
import { applyRetention, eraseClient, exportClientData } from "@/lib/services/privacy";
import { erasedEmail } from "@/domain/clients/privacy";
import { createAdmin, createClientRecord, createTrip, resetDatabase } from "./helpers";

const staff = async (roles: ("ADMIN" | "CASE_MANAGER")[] = ["ADMIN"]) => {
  const u = await createAdmin(`staff-${Math.random()}@aalmaram.test`);
  await prisma.user.update({ where: { id: u.id }, data: { roles } });
  return { id: u.id, name: u.name, email: u.email, roles };
};

/** A finished trip with everything a traveller leaves behind. */
async function finishedTripWithTraces() {
  const client = await createClientRecord({ name: "Hannah Test (demo)" });
  await prisma.client.update({ where: { id: client.id }, data: { phone: "+44 7700 900000", city: "Bristol", generalPreferences: "Quiet rooms", status: "CONFIRMED" } });
  const trip = await createTrip(client.id);
  await prisma.trip.update({ where: { id: trip.id }, data: { status: "COMPLETED", name: "Hannah's week (demo)", stayNotes: "Room near the lift" } });
  await prisma.tripRequirements.create({ data: { tripId: trip.id, summary: "Wants a calm week", mustHaves: ["sea view"] } });
  await prisma.conversation.create({ data: { clientId: client.id, tripId: trip.id, channel: "CALL", occurredAt: new Date(), transcript: "We talked about the week." } });
  await prisma.changeRequest.create({ data: { itineraryId: trip.itinerary!.id, message: "Could we move dinner?" } });
  const feedback = await prisma.tripFeedback.create({
    data: { tripId: trip.id, clientId: client.id, score: 5, comment: "Lovely week", consentVersion: "v", quoteConsentAt: new Date(), photoConsentAt: new Date(), attribution: "Hannah, Bristol", approvedAt: new Date() },
  });
  const photoKey = newStorageKey("feedback", "jpg");
  await putObject(photoKey, Buffer.from("photo"), "image/jpeg");
  await prisma.storedFile.create({ data: { ownerType: "TripFeedback", ownerId: feedback.id, key: photoKey, fileName: "beach.jpg", contentType: "image/jpeg", size: 5, purpose: "FEEDBACK_PHOTO" } });
  const docKey = newStorageKey("documents", "pdf");
  await putObject(docKey, Buffer.from("%PDF"), "application/pdf");
  await prisma.storedFile.create({ data: { ownerType: "Trip", ownerId: trip.id, key: docKey, fileName: "voucher-hannah.pdf", contentType: "application/pdf", size: 4, purpose: "TRAVEL_DOCUMENT" } });
  await prisma.activityLog.create({ data: { action: "client.portal_signed_in", entityType: "Client", entityId: client.id, actorLabel: "Hannah Test (demo)" } });
  return { client, trip, feedback, photoKey, docKey };
}

describe("client export and erasure (ACX.3, integration)", () => {
  beforeEach(resetDatabase);
  afterEach(() => vi.clearAllMocks());

  it("exports what we hold, without password or token hashes", async () => {
    const admin = await staff();
    const { client } = await finishedTripWithTraces();
    await prisma.client.update({ where: { id: client.id }, data: { passwordHash: "hash", passwordSetAt: new Date() } });

    const data = await exportClientData(client.id, admin);
    const json = JSON.stringify(data);
    expect(data.client.email).toBe(client.email);
    expect(json).toContain("We talked about the week.");
    expect(json).toContain("Could we move dinner?");
    expect(json).toContain("Lovely week");
    expect(json).toContain("voucher-hannah.pdf");
    expect(json).not.toMatch(/passwordHash|shareTokenHash|inviteTokenHash|"hash"/);
    expect(await prisma.activityLog.count({ where: { action: "client.exported", entityId: client.id } })).toBe(1);
  });

  it("erases personal data and files, keeps the trip shell, and cannot run twice", async () => {
    const admin = await staff();
    const { client, trip, feedback, photoKey, docKey } = await finishedTripWithTraces();

    expect(await eraseClient(client.id, admin)).toEqual({ trips: 1, files: 2, filesRemoved: 2 });

    const after = await prisma.client.findUniqueOrThrow({ where: { id: client.id } });
    expect(after).toMatchObject({ name: "Erased client", email: erasedEmail(client.id), phone: null, city: null, generalPreferences: null, passwordHash: null, status: "ARCHIVED" });
    expect(await prisma.conversation.count({ where: { clientId: client.id } })).toBe(0);
    expect(await prisma.changeRequest.count()).toBe(0);
    expect(await prisma.trip.findUniqueOrThrow({ where: { id: trip.id } })).toMatchObject({ name: "Erased trip", stayNotes: null, status: "COMPLETED" });
    expect(await prisma.tripRequirements.findUniqueOrThrow({ where: { tripId: trip.id } })).toMatchObject({ summary: "", mustHaves: [] });
    expect(await prisma.tripFeedback.findUniqueOrThrow({ where: { id: feedback.id } })).toMatchObject({ score: 5, comment: null, attribution: null, approvedAt: null, quoteConsentAt: null });
    expect(await prisma.storedFile.count()).toBe(0);
    expect(await getObject(photoKey)).toBeNull();
    expect(await getObject(docKey)).toBeNull();
    expect(await prisma.activityLog.count({ where: { actorLabel: "Hannah Test (demo)" } })).toBe(0);
    expect(await prisma.activityLog.count({ where: { action: "client.erased", entityId: client.id } })).toBe(1);

    await expect(eraseClient(client.id, admin)).rejects.toThrow(/already been erased/);
  });

  it("is for admins only, and waits until no trip is being paid for, booked or travelled", async () => {
    const { client, trip } = await finishedTripWithTraces();
    await expect(eraseClient(client.id, await staff(["CASE_MANAGER"]))).rejects.toThrow(/Only an admin/);

    await prisma.trip.update({ where: { id: trip.id }, data: { status: "IN_PROGRESS" } });
    await expect(eraseClient(client.id, await staff())).rejects.toThrow(/being paid for, booked or travelled/);
    expect((await prisma.client.findUniqueOrThrow({ where: { id: client.id } })).name).toBe("Hannah Test (demo)");
  });

  it("retention erases stale leads and drops old agency enquiries, nothing newer", async () => {
    const old = new Date("2023-01-01T00:00:00Z");
    const stale = await prisma.client.create({ data: { name: "Old lead (demo)", email: "old-lead@example.com", status: "LEAD" } });
    const fresh = await prisma.client.create({ data: { name: "New lead (demo)", email: "new-lead@example.com", status: "LEAD" } });
    const staleWithTrip = await prisma.client.create({ data: { name: "Old lead with trip (demo)", email: "old-trip@example.com", status: "LEAD" } });
    await createTrip(staleWithTrip.id);
    await prisma.$executeRaw`UPDATE "Client" SET "updatedAt" = ${old} WHERE "id" IN (${stale.id}, ${staleWithTrip.id})`;
    await prisma.agencyEnquiry.create({ data: { agencyName: "Old (demo)", contactName: "A", email: "a@old.test", clientVolume: "1-5", consentAt: old } });
    await prisma.agencyEnquiry.create({ data: { agencyName: "New (demo)", contactName: "B", email: "b@new.test", clientVolume: "1-5", consentAt: new Date() } });
    await prisma.$executeRaw`UPDATE "AgencyEnquiry" SET "updatedAt" = ${old} WHERE "agencyName" = 'Old (demo)'`;

    await prisma.notificationLog.createMany({ data: [
      { template: "tripReadyNotice", transport: "log", recipientHash: "h", status: "SENT", createdAt: old },
      { template: "tripReadyNotice", transport: "log", recipientHash: "h", status: "SENT" },
    ] });

    expect(await applyRetention(new Date())).toEqual({ leadsErased: 1, enquiriesDeleted: 1, notificationsDeleted: 1 });
    expect((await prisma.client.findUniqueOrThrow({ where: { id: stale.id } })).email).toBe(erasedEmail(stale.id));
    expect((await prisma.client.findUniqueOrThrow({ where: { id: fresh.id } })).name).toBe("New lead (demo)");
    expect((await prisma.client.findUniqueOrThrow({ where: { id: staleWithTrip.id } })).name).toBe("Old lead with trip (demo)");
    expect((await prisma.agencyEnquiry.findMany()).map((e) => e.agencyName)).toEqual(["New (demo)"]);
    // A second run finds nothing: erased leads are not erased again.
    expect(await applyRetention(new Date())).toEqual({ leadsErased: 0, enquiriesDeleted: 0, notificationsDeleted: 0 });
  });
});
