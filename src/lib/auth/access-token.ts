import "server-only";
import { createHash, randomBytes } from "node:crypto";

/**
 * One-time link tokens (agency invites and password resets). The link carries
 * a random token; the database keeps only its SHA-256, so a leaked database
 * cannot be turned into working links. Tokens expire and are cleared on use.
 */

export const INVITE_TTL_HOURS = 72;

export function newAccessToken(ttlHours = INVITE_TTL_HOURS) {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashAccessToken(token), expiresAt: new Date(Date.now() + ttlHours * 3_600_000) };
}

export function hashAccessToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

/** Shape check before any database lookup: 43 base64url characters. */
export function looksLikeAccessToken(token: string): boolean {
  return /^[A-Za-z0-9_-]{43}$/.test(token);
}
