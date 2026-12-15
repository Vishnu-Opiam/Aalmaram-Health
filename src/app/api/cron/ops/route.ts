import { NextResponse, type NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";
import { flagOverdueBookings } from "@/lib/services/operations";
import { advanceTripsByDate } from "@/lib/services/after-trip";
import { purgeExpiredRateLimits } from "@/lib/rate-limit";
import { applyRetention } from "@/lib/services/privacy";

/**
 * Daily ops run (vercel.json "crons", AC5.5, AC8.1): flags overdue bookings and
 * opens follow-up tasks; moves ready trips to in progress on their first day and
 * completes them after their last; drops ended rate-limit windows and applies retention (ACX.3). It never contacts a vendor or a client. Same bearer check
 * as /api/cron/feed: no secret configured, no run.
 */
export async function GET(request: NextRequest) {
  const secret = env().CRON_SECRET;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  if (!secret || given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const now = new Date();
  return NextResponse.json({
    ...(await flagOverdueBookings(now)),
    ...(await advanceTripsByDate(now)),
    rateLimitsPurged: await purgeExpiredRateLimits(),
    ...(await applyRetention(now)),
  });
}
