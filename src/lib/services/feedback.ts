import "server-only";
import { revalidateTag, unstable_cache } from "next/cache";
import { after } from "next/server";
import { prisma } from "@/lib/db";
import { conflict, notFound } from "@/lib/errors";
import { approvalProblem, feedbackOpen, nextConsents, type Consents } from "@/domain/trips/after-trip";
import { keralaDay } from "@/domain/shared/dates";
import { ACTIVITY_ACTIONS, logActivity } from "@/lib/services/activity-log";
import { deleteFilesOf, openFile, storeFile } from "@/lib/services/files";
import { deleteObject } from "@/lib/storage";
import type { Staff } from "@/lib/services/operations";

/**
 * Traveller feedback and testimonials (AC8.5). The traveller's words, GP
 * answer and photos are never logged and never sent to a model; the audit
 * trail records scores, consent flags and the consent version only. The site
 * shows a quote only after staff approve it, and only while consent stands.
 */

export const MAX_FEEDBACK_PHOTOS = 3;

const owner = (id: string) => ({ type: "TripFeedback" as const, id });

async function ownTrip(clientId: string, tripId: string) {
  const trip = await prisma.trip.findFirst({ where: { id: tripId, clientId }, select: { id: true, status: true, endDate: true, agencyId: true } });
  if (!trip) throw notFound("That trip");
  return trip;
}

/** What the traveller's feedback page shows: their own answers and photo names. */
export async function loadTravellerFeedback(clientId: string, tripId: string, now = new Date()) {
  const trip = await ownTrip(clientId, tripId);
  const feedback = await prisma.tripFeedback.findUnique({
    where: { tripId },
    select: { id: true, score: true, comment: true, gpResponse: true, quoteConsentAt: true, photoConsentAt: true, gpConsentAt: true, approvedAt: true },
  });
  const photos = feedback
    ? await prisma.storedFile.findMany({ where: { ownerType: "TripFeedback", ownerId: feedback.id }, orderBy: { createdAt: "asc" }, select: { id: true, fileName: true } })
    : [];
  return { open: feedbackOpen(trip, keralaDay(now)), consentsOffered: trip.agencyId === null, feedback, photos };
}

export type FeedbackInput = { score: number; comment: string | null; gpResponse: string | null; consents: Consents };

export async function saveFeedback(client: { id: string; name: string }, tripId: string, input: FeedbackInput, now = new Date()) {
  const trip = await ownTrip(client.id, tripId);
  if (!feedbackOpen(trip, keralaDay(now))) throw conflict("Feedback opens on the last day of your trip.");
  const comment = input.comment?.trim() || null;
  const gpResponse = input.gpResponse?.trim() || null;
  // An agency's traveller is the agency's client, possibly under the agency's own brand: we never ask
  // them for publicity consent. Consent to quote words that aren't there means nothing either.
  const direct = trip.agencyId === null;
  const wanted: Consents = {
    quote: direct && input.consents.quote && comment !== null,
    photos: direct && input.consents.photos,
    gp: direct && input.consents.gp && gpResponse !== null,
  };

  const current = await prisma.tripFeedback.findUnique({
    where: { tripId },
    select: { id: true, comment: true, quoteConsentAt: true, photoConsentAt: true, gpConsentAt: true, consentVersion: true, approvedAt: true },
  });
  const next = nextConsents(current ?? { quoteConsentAt: null, photoConsentAt: null, gpConsentAt: null, consentVersion: null, approvedAt: null }, wanted, now);
  // Changed words are new words: staff approve them again.
  const approvedAt = current && current.comment !== comment ? null : next.approvedAt;
  const data = {
    score: input.score,
    comment,
    gpResponse,
    consentVersion: next.consentVersion,
    quoteConsentAt: next.quoteConsentAt,
    photoConsentAt: next.photoConsentAt,
    gpConsentAt: next.gpConsentAt,
    approvedAt,
    ...(approvedAt ? {} : { approvedById: null, attribution: null }),
  };
  const saved = current
    ? await prisma.tripFeedback.update({ where: { tripId }, data, select: { id: true } })
    : await prisma.tripFeedback.create({ data: { tripId, clientId: client.id, ...data }, select: { id: true } });

  // Photos go with their consent.
  if (!next.photoConsentAt) await deleteFilesOf(owner(saved.id));

  await logActivity({
    action: ACTIVITY_ACTIONS.FEEDBACK_RECEIVED,
    entityType: "TripFeedback",
    entityId: saved.id,
    actorLabel: client.name,
    metadata: {
      tripId,
      score: input.score,
      quote: wanted.quote,
      photos: wanted.photos,
      gp: wanted.gp,
      consentVersion: next.consentVersion,
      withdrawn: Boolean(next.withdrawn),
      approvalCleared: Boolean(current?.approvedAt && !approvedAt),
    },
  });
  return saved;
}

export async function addFeedbackPhoto(client: { id: string; name: string }, tripId: string, file: File) {
  await ownTrip(client.id, tripId);
  const feedback = await prisma.tripFeedback.findUnique({ where: { tripId }, select: { id: true, photoConsentAt: true } });
  if (!feedback) throw conflict("Send your feedback first, then add photos.");
  if (!feedback.photoConsentAt) throw conflict("Tick the photo consent first.");
  const count = await prisma.storedFile.count({ where: { ownerType: "TripFeedback", ownerId: feedback.id } });
  if (count >= MAX_FEEDBACK_PHOTOS) throw conflict(`You can add up to ${MAX_FEEDBACK_PHOTOS} photos.`);
  return storeFile({ owner: owner(feedback.id), purpose: "FEEDBACK_PHOTO", file, actor: { id: null, name: client.name }, imagesOnly: true });
}

export async function removeFeedbackPhoto(client: { id: string; name: string }, tripId: string, fileId: string) {
  await ownTrip(client.id, tripId);
  const feedback = await prisma.tripFeedback.findUnique({ where: { tripId }, select: { id: true } });
  const file = feedback
    ? await prisma.storedFile.findFirst({ where: { id: fileId, ownerType: "TripFeedback", ownerId: feedback.id }, select: { key: true } })
    : null;
  if (!file) throw notFound("That photo");
  await deleteObject(file.key);
  await prisma.storedFile.delete({ where: { id: fileId } });
  await logActivity({ action: ACTIVITY_ACTIONS.FILE_REMOVED, entityType: "StoredFile", entityId: fileId, actorLabel: client.name, metadata: { ownerType: "TripFeedback" } });
}

// --- Staff ---------------------------------------------------------------------

/** `/admin/feedback`. INTERNAL: includes the GP answer, for staff only. */
export async function listFeedback(paging: { skip: number; take: number }) {
  const rows = await prisma.tripFeedback.findMany({
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: paging?.skip,
    take: paging?.take,
    select: {
      id: true,
      score: true,
      comment: true,
      gpResponse: true,
      consentVersion: true,
      quoteConsentAt: true,
      photoConsentAt: true,
      gpConsentAt: true,
      approvedAt: true,
      attribution: true,
      createdAt: true,
      trip: { select: { id: true, name: true, client: { select: { name: true, city: true } }, agency: { select: { name: true } } } },
    },
  });
  const photos = rows.length
    ? await prisma.storedFile.findMany({ where: { ownerType: "TripFeedback", ownerId: { in: rows.map((r) => r.id) } }, select: { id: true, ownerId: true, fileName: true } })
    : [];
  return rows.map((r) => ({ ...r, photos: photos.filter((p) => p.ownerId === r.id) }));
}

export async function approveTestimonial(feedbackId: string, attribution: string, actor: Staff, now = new Date()) {
  const f = await prisma.tripFeedback.findUnique({ where: { id: feedbackId }, select: { quoteConsentAt: true, comment: true, consentVersion: true } });
  if (!f) throw notFound("That feedback");
  const problem = approvalProblem(f, attribution);
  if (problem) throw conflict(problem);
  // Guarded on consent still standing, so a withdrawal a moment earlier wins.
  const r = await prisma.tripFeedback.updateMany({
    where: { id: feedbackId, quoteConsentAt: { not: null } },
    data: { approvedAt: now, approvedById: actor.id, attribution: attribution.trim() },
  });
  if (r.count === 0) throw conflict("The traveller has withdrawn consent.");
  await logActivity({
    action: ACTIVITY_ACTIONS.TESTIMONIAL_APPROVED,
    entityType: "TripFeedback",
    entityId: feedbackId,
    actorUserId: actor.id,
    actorLabel: actor.name,
    metadata: { approved: true, consentVersion: f.consentVersion },
  });
}

export async function withdrawTestimonial(feedbackId: string, actor: Staff) {
  const r = await prisma.tripFeedback.updateMany({ where: { id: feedbackId, approvedAt: { not: null } }, data: { approvedAt: null, approvedById: null } });
  if (r.count === 0) throw notFound("That published testimonial");
  await logActivity({ action: ACTIVITY_ACTIONS.TESTIMONIAL_APPROVED, entityType: "TripFeedback", entityId: feedbackId, actorUserId: actor.id, actorLabel: actor.name, metadata: { approved: false } });
}

// --- Public ----------------------------------------------------------------------

const PUBLISHED = { approvedAt: { not: null }, quoteConsentAt: { not: null } } as const;

/** Quotes for the website: approved by staff, consent standing. Never anything else. */
export async function loadApprovedTestimonials(limit = 3) {
  const rows = await prisma.tripFeedback.findMany({
    where: PUBLISHED,
    orderBy: { approvedAt: "desc" },
    take: limit,
    select: { id: true, comment: true, attribution: true, photoConsentAt: true },
  });
  const photos = rows.some((r) => r.photoConsentAt)
    ? await prisma.storedFile.findMany({
        where: { ownerType: "TripFeedback", ownerId: { in: rows.filter((r) => r.photoConsentAt).map((r) => r.id) } },
        orderBy: { createdAt: "asc" },
        select: { id: true, ownerId: true },
      })
    : [];
  return rows.map((r) => ({ id: r.id, quote: r.comment!, attribution: r.attribution!, photoIds: photos.filter((p) => p.ownerId === r.id).map((p) => p.id) }));
}

/** A photo of a published testimonial whose traveller agreed to photos; null for every other file. */
export async function openTestimonialPhoto(fileId: string) {
  const file = await prisma.storedFile.findFirst({ where: { id: fileId, ownerType: "TripFeedback", purpose: "FEEDBACK_PHOTO" }, select: { ownerId: true } });
  if (!file) return null;
  const published = await prisma.tripFeedback.count({ where: { id: file.ownerId, ...PUBLISHED, photoConsentAt: { not: null } } });
  return published ? openFile(fileId).catch(() => null) : null;
}

/** Saves and approvals revalidate this, so a withdrawn consent leaves the site on the next request. */
export const TESTIMONIALS_TAG = "site-testimonials";

/**
 * Call from a Server Action after a save, approval or withdrawal. Run in `after()`: a
 * revalidation inside the action makes Next re-render the page into the action's
 * response, and on a freshly started server that stream never finished (the form
 * stuck on "Saving…"). Our forms navigate with a full page load anyway.
 */
export function refreshSiteTestimonials() {
  after(() => revalidateTag(TESTIMONIALS_TAG));
}

/** The homepage's quotes, cached like the site's package data. No database (a build), no quotes. */
export const loadSiteTestimonials = unstable_cache(
  () => loadApprovedTestimonials().catch(() => []),
  ["site-testimonials"],
  { revalidate: 300, tags: [TESTIMONIALS_TAG] },
);
