import "server-only";
import type { FilePurpose } from "@prisma/client";
import { prisma } from "@/lib/db";
import { conflict, notFound } from "@/lib/errors";
import { ACTIVITY_ACTIONS, logActivity, type ActivityEntity } from "@/lib/services/activity-log";
import { deleteObject, getObject, newStorageKey, putObject, sniffDocument } from "@/lib/storage";

/**
 * Stored files (AC5.1) on top of the private storage seam. Only the purposes in
 * `FilePurpose` exist; none is medical. Staff download through `/admin/files/<id>`;
 * a traveller downloads only their own trip's travel documents (`/trip/files/<id>`).
 */

export const MAX_FILE_BYTES = 5 * 1024 * 1024;

type Owner = { type: Extract<ActivityEntity, "Booking" | "Trip" | "TripFeedback">; id: string };

/** Keeps a display name safe to show and to put in a download header. */
export function cleanFileName(name: string, ext: string): string {
  const base = name.replace(/\.[^.]*$/, "").replace(/[^\w\- ]+/g, "").trim().slice(0, 80) || "file";
  return `${base}.${ext}`;
}

/** `actor.id` is null when a traveller uploads (their own feedback photos). `imagesOnly` refuses PDFs. */
export async function storeFile(input: { owner: Owner; purpose: FilePurpose; file: File; actor: { id: string | null; name: string }; imagesOnly?: boolean }) {
  const { file } = input;
  if (file.size === 0) throw conflict("That file is empty.");
  if (file.size > MAX_FILE_BYTES) throw conflict("Files can be up to 5 MB.");
  const data = Buffer.from(await file.arrayBuffer());
  const kind = sniffDocument(data);
  if (!kind) throw conflict("Upload a PDF, PNG, JPEG or WebP file.");
  if (input.imagesOnly && !kind.contentType.startsWith("image/")) throw conflict("Upload a PNG, JPEG or WebP photo.");

  const key = newStorageKey(`${input.owner.type.toLowerCase()}s`, kind.ext);
  await putObject(key, data, kind.contentType);
  const stored = await prisma.storedFile.create({
    data: {
      ownerType: input.owner.type,
      ownerId: input.owner.id,
      key,
      fileName: cleanFileName(file.name, kind.ext),
      contentType: kind.contentType,
      size: data.length,
      purpose: input.purpose,
      uploadedByUserId: input.actor.id,
    },
    select: { id: true },
  });
  await logActivity({
    action: ACTIVITY_ACTIONS.FILE_UPLOADED,
    entityType: "StoredFile",
    entityId: stored.id,
    actorUserId: input.actor.id,
    actorLabel: input.actor.name,
    metadata: { ownerType: input.owner.type, ownerId: input.owner.id, purpose: input.purpose },
  });
  return stored;
}

export function listFiles(owner: Owner) {
  return prisma.storedFile.findMany({
    where: { ownerType: owner.type, ownerId: owner.id },
    orderBy: { createdAt: "desc" },
    select: { id: true, fileName: true, size: true, purpose: true, createdAt: true },
  });
}

/** For the staff download route; the caller has already checked the session. */
export async function openFile(id: string) {
  const file = await prisma.storedFile.findUnique({ where: { id }, select: { key: true, fileName: true, contentType: true } });
  if (!file) throw notFound("That file");
  const object = await getObject(file.key);
  if (!object) throw notFound("That file");
  return { ...file, object };
}

/** Vouchers and travel documents staff upload for the traveller (AC7.6). */
export function listTravelDocuments(tripId: string) {
  return prisma.storedFile.findMany({
    where: { ownerType: "Trip", ownerId: tripId, purpose: "TRAVEL_DOCUMENT" },
    orderBy: { createdAt: "desc" },
    select: { id: true, fileName: true, size: true, createdAt: true },
  });
}

/** A travel document of one of this traveller's trips, or null (every other file, and anyone else's). */
export async function openTravellerFile(id: string, clientId: string) {
  const file = await prisma.storedFile.findFirst({ where: { id, ownerType: "Trip", purpose: "TRAVEL_DOCUMENT" }, select: { ownerId: true } });
  if (!file) return null;
  const mine = await prisma.trip.count({ where: { id: file.ownerId, clientId } });
  return mine ? openFile(id).catch(() => null) : null;
}

/** Staff take back a travel document uploaded by mistake. */
export async function removeTravelDocument(id: string, tripId: string, actor: { id: string; name: string }) {
  const file = await prisma.storedFile.findFirst({ where: { id, ownerType: "Trip", ownerId: tripId, purpose: "TRAVEL_DOCUMENT" }, select: { key: true } });
  if (!file) throw notFound("That document");
  await deleteObject(file.key);
  await prisma.storedFile.delete({ where: { id } });
  await logActivity({ action: ACTIVITY_ACTIONS.FILE_REMOVED, entityType: "StoredFile", entityId: id, actorUserId: actor.id, actorLabel: actor.name, metadata: { ownerType: "Trip", ownerId: tripId } });
}

/** Removes an owner's files from storage and the table (call when the owner goes). */
export async function deleteFilesOf(owner: Owner) {
  const files = await prisma.storedFile.findMany({ where: { ownerType: owner.type, ownerId: owner.id }, select: { id: true, key: true } });
  for (const f of files) await deleteObject(f.key);
  await prisma.storedFile.deleteMany({ where: { id: { in: files.map((f) => f.id) } } });
}
