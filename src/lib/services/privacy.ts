import "server-only";
import { prisma } from "@/lib/db";
import { conflict, forbidden, notFound } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { deleteObject } from "@/lib/storage";
import type { CurrentUser } from "@/lib/auth/guards";

/** Staff, or the daily run (no user id). */
export type PrivacyActor = Pick<CurrentUser, "name" | "roles"> & { id: string | null };
export const RETENTION_RUN: PrivacyActor = { id: null, name: "Daily retention run", roles: ["ADMIN"] };
import { ERASED_NAME, ERASED_TEXT, erasedEmail, erasureBlocker, retentionCutoff } from "@/domain/clients/privacy";
import { ACTIVITY_ACTIONS, logActivity } from "@/lib/services/activity-log";
import { refreshSiteTestimonials } from "@/lib/services/feedback";

/**
 * Export and erasure of one client's personal data, and retention (ACX.3).
 * Data inventory and what is kept on purpose: docs/platform/data-inventory.md.
 */

/** Everything we hold about a client as they gave it or as we wrote it; never password hashes or token hashes. */
export async function exportClientData(clientId: string, actor: CurrentUser) {
  const client = await prisma.client.findUnique({
    where: { id: clientId },
    select: {
      id: true, name: true, email: true, phone: true, dateOfBirth: true, addressLine: true, city: true, postcode: true,
      country: true, sex: true, ageBand: true, status: true, generalPreferences: true, marketingOptIn: true,
      termsAcceptedAt: true, lastPortalLoginAt: true, createdAt: true, updatedAt: true,
      agency: { select: { name: true } },
      conversations: { orderBy: { occurredAt: "asc" }, select: { channel: true, occurredAt: true, transcript: true, summary: true } },
      trips: {
        orderBy: { startDate: "asc" },
        select: {
          id: true, name: true, startDate: true, endDate: true, travellers: true, status: true, arrivalTime: true, departureTime: true, stayNotes: true,
          requirements: { select: { summary: true, pace: true, mustHaves: true, avoid: true, interests: true } },
          itinerary: {
            select: {
              clientNotes: true,
              items: { orderBy: { startsAt: "asc" }, select: { startsAt: true, customTitle: true, clientFacingNotes: true, component: { select: { name: true } } } },
              changeRequests: { orderBy: { createdAt: "asc" }, select: { message: true, status: true, createdAt: true } },
            },
          },
          feedback: { select: { score: true, comment: true, gpResponse: true, quoteConsentAt: true, photoConsentAt: true, gpConsentAt: true, attribution: true, createdAt: true } },
          complaints: { select: { raisedBy: true, summary: true, status: true, response: true, createdAt: true } },
          invoices: { select: { number: true, kind: true, status: true, issuedAt: true, billToSnapshot: true } },
        },
      },
    },
  });
  if (!client) throw notFound("That client");
  const tripIds = client.trips.map((t) => t.id);
  const files = await prisma.storedFile.findMany({
    where: { ownerType: "Trip", ownerId: { in: tripIds }, purpose: "TRAVEL_DOCUMENT" },
    select: { fileName: true, contentType: true, createdAt: true },
  });
  await logActivity({ action: ACTIVITY_ACTIONS.CLIENT_EXPORTED, entityType: "Client", entityId: clientId, actorUserId: actor.id, actorLabel: actor.name, metadata: { trips: tripIds.length } });
  return { exportedAt: new Date().toISOString(), client, travelDocuments: files };
}

/**
 * Replaces the client's personal data with placeholders and deletes what only they wrote or sent:
 * conversations, change requests, feedback words and photos, travel documents, trip reports.
 * Kept on purpose: invoices and payments (money records, with the bill-to name on the invoice),
 * bookings and vendor confirmations, and the audit trail (ids only; client labels are replaced).
 */
export async function eraseClient(clientId: string, actor: PrivacyActor) {
  if (!actor.roles.includes("ADMIN")) throw forbidden("Only an admin can erase a client's data.");
  const client = await prisma.client.findUnique({
    where: { id: clientId },
    select: { name: true, status: true, email: true, trips: { select: { id: true, status: true, itinerary: { select: { id: true } } } } },
  });
  if (!client) throw notFound("That client");
  if (client.email === erasedEmail(clientId)) throw conflict("This client's data has already been erased.");
  const blocker = erasureBlocker(client.trips);
  if (blocker) throw conflict(blocker);

  const tripIds = client.trips.map((t) => t.id);
  const itineraryIds = client.trips.flatMap((t) => (t.itinerary ? [t.itinerary.id] : []));
  const feedbackIds = (await prisma.tripFeedback.findMany({ where: { tripId: { in: tripIds } }, select: { id: true } })).map((f) => f.id);
  const files = await prisma.storedFile.findMany({
    where: {
      OR: [
        { ownerType: "Trip", ownerId: { in: tripIds }, purpose: "TRAVEL_DOCUMENT" },
        { ownerType: "TripFeedback", ownerId: { in: feedbackIds } },
      ],
    },
    select: { id: true, key: true },
  });

  await prisma.$transaction(async (tx) => {
    await tx.client.update({
      where: { id: clientId },
      data: {
        name: ERASED_NAME, email: erasedEmail(clientId), phone: null, dateOfBirth: null, addressLine: null, city: null, postcode: null,
        country: null, sex: null, ageBand: null, generalPreferences: null, marketingOptIn: false,
        passwordHash: null, passwordSetAt: null, status: "ARCHIVED",
      },
    });
    await tx.conversation.deleteMany({ where: { clientId } });
    await tx.trip.updateMany({ where: { id: { in: tripIds }, status: "PLANNING" }, data: { status: "CANCELLED" } });
    await tx.trip.updateMany({ where: { id: { in: tripIds } }, data: { name: "Erased trip", stayNotes: null } });
    await tx.tripRequirements.updateMany({ where: { tripId: { in: tripIds } }, data: { summary: "", mustHaves: [], avoid: [], interests: [] } });
    await tx.itinerary.updateMany({ where: { id: { in: itineraryIds } }, data: { adminNotes: null, clientNotes: null } });
    await tx.itineraryItem.updateMany({ where: { itineraryId: { in: itineraryIds } }, data: { clientFacingNotes: null, internalNotes: null } });
    await tx.changeRequest.deleteMany({ where: { itineraryId: { in: itineraryIds } } });
    await tx.report.deleteMany({ where: { itineraryId: { in: itineraryIds } } });
    await tx.booking.updateMany({ where: { itineraryItem: { itineraryId: { in: itineraryIds } } }, data: { requestSubject: null, requestBody: null } });
    await tx.tripFeedback.updateMany({
      where: { id: { in: feedbackIds } },
      data: { comment: null, gpResponse: null, attribution: null, approvedAt: null, approvedById: null, quoteConsentAt: null, photoConsentAt: null, gpConsentAt: null },
    });
    await tx.complaint.updateMany({ where: { tripId: { in: tripIds } }, data: { summary: ERASED_TEXT } });
    await tx.complaint.updateMany({ where: { tripId: { in: tripIds }, response: { not: null } }, data: { response: ERASED_TEXT } });
    await tx.task.updateMany({ where: { tripId: { in: tripIds } }, data: { note: null } });
    await tx.incident.updateMany({ where: { tripId: { in: tripIds } }, data: { note: null } });
    await tx.storedFile.deleteMany({ where: { id: { in: files.map((f) => f.id) } } });
    // The audit trail keeps ids; only labels that were the client's own name go.
    await tx.activityLog.updateMany({
      where: { actorUserId: null, actorLabel: client.name, entityId: { in: [clientId, ...tripIds, ...itineraryIds, ...feedbackIds] } },
      data: { actorLabel: ERASED_NAME },
    });
  });

  // Rows are gone first, so a storage failure leaves an orphan object, never a dangling row.
  let filesRemoved = 0;
  for (const f of files) {
    try {
      await deleteObject(f.key);
      filesRemoved += 1;
    } catch (error) {
      logger.error("erasure: stored object not deleted", error, { fileId: f.id });
    }
  }
  refreshSiteTestimonials();
  await logActivity({
    action: ACTIVITY_ACTIONS.CLIENT_ERASED,
    entityType: "Client",
    entityId: clientId,
    actorUserId: actor.id,
    actorLabel: actor.name,
    metadata: { trips: tripIds.length, files: files.length, filesRemoved },
  });
  return { trips: tripIds.length, files: files.length, filesRemoved };
}

/**
 * Daily ops run: website leads that never became a trip, agency enquiries that never
 * became an agency, and delivery records (ACX.1), untouched for the retention period. Leads are erased, not deleted,
 * so the audit trail's ids still point somewhere.
 */
export async function applyRetention(now: Date, system: PrivacyActor = RETENTION_RUN) {
  const cutoff = retentionCutoff(now);
  const leads = await prisma.client.findMany({
    where: { status: "LEAD", trips: { none: {} }, updatedAt: { lt: cutoff }, NOT: { email: { endsWith: "@erased.invalid" } } },
    select: { id: true },
    take: 200,
  });
  for (const lead of leads) await eraseClient(lead.id, system);
  const { count: enquiries } = await prisma.agencyEnquiry.deleteMany({ where: { agency: null, updatedAt: { lt: cutoff } } });
  const { count: notifications } = await prisma.notificationLog.deleteMany({ where: { createdAt: { lt: cutoff } } });
  if (leads.length || enquiries) {
    await logActivity({ action: ACTIVITY_ACTIONS.RETENTION_APPLIED, entityType: "Client", entityId: "retention", actorLabel: system.name, metadata: { leadsErased: leads.length, enquiriesDeleted: enquiries } });
  }
  return { leadsErased: leads.length, enquiriesDeleted: enquiries, notificationsDeleted: notifications };
}
