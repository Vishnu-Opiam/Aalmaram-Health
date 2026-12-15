import "server-only";
import type { StandardKey } from "@prisma/client";
import { revalidateTag, unstable_cache } from "next/cache";
import { after } from "next/server";
import { prisma } from "@/lib/db";
import { conflict, notFound } from "@/lib/errors";
import { keralaDay } from "@/domain/shared/dates";
import { orderStandards, standardTextProblem } from "@/domain/site/standards";
import { currentVettingWhere, vettingProblem, type VettingRecord } from "@/domain/vendors/vetting";
import { ACTIVITY_ACTIONS, logActivity } from "@/lib/services/activity-log";
import { logger } from "@/lib/logger";
import type { Staff } from "@/lib/services/operations";

/**
 * Standards and vetting (AC9.1 to AC9.3). Vetting records are internal; what
 * leaves admin is only "every bookable provider is checked" (the trust strip)
 * and the published SOP summaries.
 */

// ---------------------------------------------------------------------------
// AC9.1: vetting records
// ---------------------------------------------------------------------------

export type VettingInput = VettingRecord & {
  visitedBy: string;
  licenceReference: string | null;
  insuranceSeen: boolean;
  notes: string | null;
};

export async function recordVetting(vendorId: string, input: VettingInput, actor: Staff, now = new Date()) {
  const vendor = await prisma.vendor.findUnique({ where: { id: vendorId }, select: { id: true } });
  if (!vendor) throw notFound("That vendor");
  const problem = vettingProblem(input, keralaDay(now));
  if (problem) throw conflict(problem);
  const record = await prisma.vendorVetting.create({
    data: { vendorId, ...input, recordedById: actor.id },
    select: { id: true },
  });
  await logActivity({
    action: ACTIVITY_ACTIONS.VETTING_RECORDED,
    entityType: "Vendor",
    entityId: vendorId,
    actorUserId: actor.id,
    actorLabel: actor.name,
    metadata: { vettingId: record.id, licenceChecked: input.licenceChecked, insuranceSeen: input.insuranceSeen },
  });
  return record;
}

/** The vendor page's history. INTERNAL (licence reference and notes). */
export function listVettings(vendorId: string) {
  return prisma.vendorVetting.findMany({ where: { vendorId }, orderBy: [{ visitedInPersonAt: "desc" }, { createdAt: "desc" }] });
}

/** Vendors that can be booked: active, with at least one active component. */
const BOOKABLE_VENDOR = { status: "ACTIVE", components: { some: { status: "ACTIVE" } } } as const;

/** How many bookable vendors there are, and how many lack a current record. */
export async function vettingCoverage(now = new Date()) {
  const today = keralaDay(now);
  const [bookable, unchecked] = await Promise.all([
    prisma.vendor.count({ where: BOOKABLE_VENDOR }),
    prisma.vendor.count({ where: { ...BOOKABLE_VENDOR, vettings: { none: currentVettingWhere(today) } } }),
  ]);
  return { bookable, unchecked };
}

/** AC9.2: true when there is at least one bookable vendor and every one has a current record. */
export async function allBookableVendorsChecked(now = new Date()): Promise<boolean> {
  const { bookable, unchecked } = await vettingCoverage(now);
  return bookable > 0 && unchecked === 0;
}

// ---------------------------------------------------------------------------
// AC9.3: SOP summaries
// ---------------------------------------------------------------------------

export function listStandards() {
  return prisma.standardSummary.findMany();
}

export async function saveStandard(key: StandardKey, input: { title: string; summary: string; version: string }, actor: Staff) {
  const problem = standardTextProblem(`${input.title}\n${input.summary}`);
  if (problem) throw conflict(problem);
  await prisma.standardSummary.upsert({
    where: { key },
    create: { key, ...input, updatedById: actor.id },
    update: { ...input, updatedById: actor.id },
  });
}

export async function setStandardPublished(key: StandardKey, publish: boolean, actor: Staff, now = new Date()) {
  const row = await prisma.standardSummary.findUnique({ where: { key }, select: { title: true, summary: true, version: true, publishedAt: true } });
  if (!row) throw notFound("That summary");
  if (publish && !(row.title.trim() && row.summary.trim() && row.version.trim())) throw conflict("Write a title, a summary and a version before publishing.");
  await prisma.standardSummary.update({ where: { key }, data: { publishedAt: publish ? (row.publishedAt ?? now) : null, updatedById: actor.id } });
  await logActivity({
    action: ACTIVITY_ACTIONS.STANDARD_PUBLISHED,
    entityType: "StandardSummary",
    entityId: key,
    actorUserId: actor.id,
    actorLabel: actor.name,
    metadata: { key, version: row.version, published: publish },
  });
}

export type PublishedStandard = { key: StandardKey; title: string; summary: string; version: string; publishedOn: string };

/** Published summaries, in the fixed order. Dates as ISO strings so the result can be cached. */
export async function loadPublishedStandards(): Promise<PublishedStandard[]> {
  const rows = await prisma.standardSummary.findMany({
    where: { publishedAt: { not: null } },
    select: { key: true, title: true, summary: true, version: true, publishedAt: true },
  });
  return orderStandards(rows).map((r) => ({ key: r.key, title: r.title, summary: r.summary, version: r.version, publishedOn: r.publishedAt!.toISOString().slice(0, 10) }));
}

// ---------------------------------------------------------------------------
// What the public site reads
// ---------------------------------------------------------------------------

export const SITE_TRUST_TAG = "site-trust";

export type SiteTrust = { providersChecked: boolean; standards: PublishedStandard[] };

export async function buildSiteTrust(): Promise<SiteTrust> {
  try {
    const [providersChecked, standards] = await Promise.all([allBookableVendorsChecked(), loadPublishedStandards()]);
    return { providersChecked, standards };
  } catch (error) {
    // No database (a build) or an outage: say less, never fail the page.
    logger.warn("site.trust_fallback", { reason: error instanceof Error ? error.name : "unknown" });
    return { providersChecked: false, standards: [] };
  }
}

export const loadSiteTrust = unstable_cache(buildSiteTrust, ["site-trust"], { revalidate: 300, tags: [SITE_TRUST_TAG] });

/** Call from a Server Action after a change the site shows; runs after the response (see refreshSiteTestimonials). */
export function refreshSiteTrust() {
  after(() => revalidateTag(SITE_TRUST_TAG));
}
