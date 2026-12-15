import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { consumeRateLimit, enforceRateLimit, purgeExpiredRateLimits } from "@/lib/rate-limit";

describe("shared rate limiting (database)", () => {
  beforeEach(async () => {
    await prisma.rateLimitBucket.deleteMany();
  });

  it("allows requests up to the limit and blocks beyond it", async () => {
    for (let i = 0; i < 3; i += 1) expect((await consumeRateLimit("key", 3, 60_000)).allowed).toBe(true);
    const blocked = await consumeRateLimit("key", 3, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterMs).toBeGreaterThan(0);
    expect(blocked.retryAfterMs).toBeLessThanOrEqual(60_000);
  });

  it("keeps separate buckets per key and reports what is left", async () => {
    await consumeRateLimit("a", 1, 60_000);
    expect((await consumeRateLimit("a", 1, 60_000)).allowed).toBe(false);
    expect((await consumeRateLimit("b", 5, 60_000)).remaining).toBe(4);
    expect((await consumeRateLimit("b", 5, 60_000)).remaining).toBe(3);
  });

  it("counts every concurrent attempt once (one atomic upsert)", async () => {
    const results = await Promise.all(Array.from({ length: 12 }, () => consumeRateLimit("burst", 5, 60_000)));
    expect(results.filter((r) => r.allowed)).toHaveLength(5);
  });

  it("stores a hash, never the key, and restarts a window that has ended", async () => {
    await consumeRateLimit("account:someone@example.com", 1, 60_000);
    const [row] = await prisma.rateLimitBucket.findMany();
    expect(row.key).toMatch(/^[0-9a-f]{64}$/);
    expect(row.key).not.toContain("example.com");

    await prisma.rateLimitBucket.updateMany({ data: { resetAt: new Date(Date.now() - 1000) } });
    expect((await consumeRateLimit("account:someone@example.com", 1, 60_000)).allowed).toBe(true);
  });

  it("enforceRateLimit throws RATE_LIMITED; the daily run purges ended windows", async () => {
    await enforceRateLimit("throwing", 1, 60_000);
    const error = await enforceRateLimit("throwing", 1, 60_000).catch((e) => e);
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).status).toBe(429);

    await consumeRateLimit("old", 1, 60_000);
    await prisma.rateLimitBucket.updateMany({ data: { resetAt: new Date(Date.now() - 1000) } });
    expect(await purgeExpiredRateLimits()).toBe(2);
  });
});
