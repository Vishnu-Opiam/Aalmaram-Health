import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { AppError } from "@/lib/errors";

/**
 * Private file storage (agency logos now; trip documents in AC5). Nothing is
 * ever public: files are served through routes that check who is asking.
 *
 * - Vercel Blob (a private store) when `BLOB_STORE_ID` (OIDC) or
 *   `BLOB_READ_WRITE_TOKEN` is set.
 * - Otherwise, outside production, a local folder (`.storage/`, git-ignored).
 * - Production without a store refuses uploads with a clear message rather
 *   than writing to a disk that disappears with the instance.
 */

export type StoredObject = { body: ReadableStream<Uint8Array> | Buffer; contentType: string; size: number };

const LOCAL_ROOT = path.join(process.cwd(), ".storage");

type Driver = "blob" | "local" | "none";

export function storageDriver(): Driver {
  if (process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN) return "blob";
  return process.env.NODE_ENV === "production" ? "none" : "local";
}

function notConfigured(): never {
  throw new AppError("CONFLICT", "File uploads are not set up on this server yet. Please contact Aal Care.");
}

/** Keys are ours, never the uploader's file name: `<folder>/<random>.<ext>`. */
export function newStorageKey(folder: string, ext: string): string {
  if (!/^[a-z0-9-]+(\/[a-z0-9-]+)*$/.test(folder) || !/^[a-z0-9]{1,5}$/.test(ext)) throw new Error("Bad storage key parts.");
  return `${folder}/${randomBytes(16).toString("hex")}.${ext}`;
}

function localPath(key: string): string {
  const full = path.resolve(LOCAL_ROOT, key);
  if (!full.startsWith(LOCAL_ROOT + path.sep)) throw new Error("Storage key escapes the store.");
  return full;
}

export async function putObject(key: string, data: Buffer, contentType: string): Promise<void> {
  const driver = storageDriver();
  if (driver === "none") notConfigured();
  if (driver === "blob") {
    const { put } = await import("@vercel/blob");
    await put(key, data, { access: "private", contentType, addRandomSuffix: false, allowOverwrite: false });
    return;
  }
  const file = localPath(key);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, data);
  await fs.writeFile(`${file}.type`, contentType);
}

export async function getObject(key: string): Promise<StoredObject | null> {
  const driver = storageDriver();
  if (driver === "none") return null;
  if (driver === "blob") {
    const { get } = await import("@vercel/blob");
    const result = await get(key, { access: "private" });
    if (!result || result.statusCode !== 200) return null;
    return { body: result.stream, contentType: result.blob.contentType, size: result.blob.size };
  }
  try {
    const file = localPath(key);
    const [body, contentType] = await Promise.all([fs.readFile(file), fs.readFile(`${file}.type`, "utf8")]);
    return { body, contentType, size: body.length };
  } catch {
    return null;
  }
}

export async function deleteObject(key: string): Promise<void> {
  const driver = storageDriver();
  if (driver === "none") return;
  if (driver === "blob") {
    const { del } = await import("@vercel/blob");
    await del(key);
    return;
  }
  await fs.rm(localPath(key), { force: true });
  await fs.rm(`${localPath(key)}.type`, { force: true });
}

/** Image uploads we accept, by their first bytes (never the browser's claimed type). */
export function sniffImage(data: Buffer): { ext: string; contentType: string } | null {
  if (data.length >= 8 && data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: "png", contentType: "image/png" };
  if (data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return { ext: "jpg", contentType: "image/jpeg" };
  if (data.length >= 12 && data.subarray(0, 4).toString("ascii") === "RIFF" && data.subarray(8, 12).toString("ascii") === "WEBP") return { ext: "webp", contentType: "image/webp" };
  return null;
}

/** Documents we accept (vendor confirmations, travel documents, invoices): PDF or an image, by first bytes. */
export function sniffDocument(data: Buffer): { ext: string; contentType: string } | null {
  if (data.length >= 5 && data.subarray(0, 5).toString("ascii") === "%PDF-") return { ext: "pdf", contentType: "application/pdf" };
  return sniffImage(data);
}
