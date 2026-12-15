import "server-only";
import { createHash } from "node:crypto";
import { prisma } from "@/lib/db";
import { rateLimited } from "@/lib/errors";

/**
 * Fixed-window rate limiter shared by every server instance (ACX.2).
 *
 * One atomic upsert per attempt: a window that has ended restarts at 1, otherwise the
 * count goes up. Time comes from the database clock so instances never disagree.
 * Keys are hashed, so the table holds no emails or IP addresses.
 */
export async function consumeRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<{ allowed: boolean; remaining: number; retryAfterMs: number }> {
  const hashed = createHash("sha256").update(key).digest("hex");
  const [row] = await prisma.$queryRaw<{ count: number; retryAfterMs: number }[]>`
    INSERT INTO "RateLimitBucket" ("key", "count", "resetAt")
    VALUES (${hashed}, 1, now() + make_interval(secs => ${windowMs / 1000}))
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimitBucket"."resetAt" <= now() THEN 1 ELSE "RateLimitBucket"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimitBucket"."resetAt" <= now() THEN EXCLUDED."resetAt" ELSE "RateLimitBucket"."resetAt" END
    RETURNING "count", GREATEST(0, EXTRACT(EPOCH FROM ("resetAt" - now())) * 1000)::float8 AS "retryAfterMs"`;
  const allowed = row.count <= limit;
  return {
    allowed,
    remaining: Math.max(0, limit - row.count),
    retryAfterMs: allowed ? 0 : Math.ceil(row.retryAfterMs),
  };
}

export async function enforceRateLimit(key: string, limit: number, windowMs: number) {
  const result = await consumeRateLimit(key, limit, windowMs);
  if (!result.allowed) {
    const seconds = Math.ceil(result.retryAfterMs / 1000);
    throw rateLimited(
      `Too many attempts. Please try again in ${seconds} second${seconds === 1 ? "" : "s"}.`,
    );
  }
}

/** Daily ops run: drop windows that have ended. */
export async function purgeExpiredRateLimits(): Promise<number> {
  const { count } = await prisma.rateLimitBucket.deleteMany({ where: { resetAt: { lt: new Date() } } });
  return count;
}
