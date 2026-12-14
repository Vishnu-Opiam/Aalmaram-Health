import "server-only";
import { Prisma, type PackageVariant, type PriceStatus, type SalesChannel } from "@prisma/client";
import { prisma } from "@/lib/db";
import { notFound, validation } from "@/lib/errors";
import { ACTIVITY_ACTIONS, logActivity } from "@/lib/services/activity-log";
import { PACKAGE_DOCUMENT } from "@/domain/health-check/package-document";
import { priceInForce, testSexOnly, variantTotals } from "@/domain/health-check/pricing";
import type { HealthDayInput } from "@/domain/health-check/schedule";

type Actor = { id: string; name: string };
const D = (v: Prisma.Decimal.Value) => new Prisma.Decimal(v);

const packageInclude = {
  clinicalPartner: { select: { id: true, name: true } },
  tests: {
    orderBy: { sortOrder: "asc" },
    include: { rules: { orderBy: { id: "asc" } }, price: true },
  },
  prices: { orderBy: [{ variant: "asc" }, { effectiveFrom: "desc" }] },
  healthDayPlans: { orderBy: { dayNumber: "asc" } },
} satisfies Prisma.HealthCheckPackageInclude;

export type PackageRecord = Prisma.HealthCheckPackageGetPayload<{ include: typeof packageInclude }>;

/** The package in use: ACTIVE first, else the newest draft (staff set-up). */
export async function loadPackage(): Promise<PackageRecord | null> {
  return prisma.healthCheckPackage.findFirst({
    where: { code: PACKAGE_DOCUMENT.code },
    include: packageInclude,
  });
}

export function healthDaysOf(pkg: Pick<PackageRecord, "healthDayPlans">): HealthDayInput[] {
  return pkg.healthDayPlans.map((d) => ({
    dayNumber: d.dayNumber,
    title: d.title,
    items: (d.items as HealthDayInput["items"]) ?? [],
  }));
}

export function pricedTests(pkg: PackageRecord) {
  return pkg.tests.map((t) => ({
    sexOnly: testSexOnly(t.rules),
    inComparison: t.price?.inComparison ?? false,
    ukPrivatePriceGbp: t.price?.ukPrivatePriceGbp ?? null,
    partnerPriceInr: t.price?.partnerPriceInr ?? null,
  }));
}

/** UK comparison totals, Indian totals and the international price in force, per variant. */
export function packageMoney(pkg: PackageRecord, at = new Date()) {
  const priced = pricedTests(pkg);
  return (["CORE", "MALE", "FEMALE"] as PackageVariant[]).map((variant) => {
    const totals = variantTotals(priced, variant);
    const price = priceInForce(pkg.prices, variant, at);
    return { ...totals, price };
  });
}

/** The newest rate per quote currency, as { INR: 121, EUR: 1.16 } plus the rows. */
export async function currentFxRates() {
  const rows = await prisma.fxRate.findMany({ orderBy: { takenAt: "desc" } });
  const latest = new Map<string, (typeof rows)[number]>();
  for (const r of rows) if (!latest.has(r.quote)) latest.set(r.quote, r);
  return {
    rates: Object.fromEntries([...latest].map(([q, r]) => [q, r.rate])) as Record<string, Prisma.Decimal>,
    rows: [...latest.values()],
    history: rows,
  };
}

/** The fee in force for a channel; an agency's own trade fee wins over the general one. */
export async function feeInForce(channel: SalesChannel, agencyId: string | null = null, at = new Date()) {
  const rows = await prisma.feeSchedule.findMany({
    where: { channel, effectiveFrom: { lte: at }, OR: [{ agencyId: null }, ...(agencyId ? [{ agencyId }] : [])] },
    orderBy: { effectiveFrom: "desc" },
  });
  return (agencyId ? rows.find((r) => r.agencyId === agencyId) : undefined) ?? rows.find((r) => r.agencyId === null) ?? null;
}

// ------------------------------------------------------------------ writes

async function requirePackage(id: string) {
  const pkg = await prisma.healthCheckPackage.findUnique({ where: { id }, select: { id: true } });
  if (!pkg) throw notFound("That package");
  return pkg;
}

export async function updatePackageSettings(
  input: { packageId: string; status: "DRAFT" | "ACTIVE" | "RETIRED"; summary: string; clinicalPartnerVendorId: string | null; approved: boolean },
  actor: Actor,
) {
  await requirePackage(input.packageId);
  if (input.clinicalPartnerVendorId) {
    const v = await prisma.vendor.findUnique({ where: { id: input.clinicalPartnerVendorId }, select: { id: true } });
    if (!v) throw validation("Please choose the clinical partner.", { clinicalPartnerVendorId: ["That vendor does not exist."] });
  }
  await prisma.$transaction(async (tx) => {
    const before = await tx.healthCheckPackage.findUniqueOrThrow({ where: { id: input.packageId } });
    await tx.healthCheckPackage.update({
      where: { id: input.packageId },
      data: {
        status: input.status,
        summary: input.summary,
        clinicalPartnerVendorId: input.clinicalPartnerVendorId,
        approvedByClinicalPartnerAt: input.approved ? (before.approvedByClinicalPartnerAt ?? new Date()) : null,
        version: { increment: 1 },
      },
    });
    await logActivity(
      { action: ACTIVITY_ACTIONS.PACKAGE_UPDATED, entityType: "HealthCheckPackage", entityId: input.packageId, actorUserId: actor.id, actorLabel: actor.name, metadata: { from: before.status, to: input.status } },
      tx,
    );
  });
}

/** A new effective-dated price row: confirmed prices are never edited in place. */
export async function addPackagePrice(
  input: { packageId: string; variant: PackageVariant; partnerCostGbp: number; status: PriceStatus; effectiveFrom: Date; note: string | null },
  actor: Actor,
) {
  await requirePackage(input.packageId);
  await prisma.$transaction(async (tx) => {
    const row = await tx.packagePrice.create({
      data: {
        packageId: input.packageId,
        variant: input.variant,
        partnerCostGbp: D(input.partnerCostGbp.toFixed(2)),
        status: input.status,
        effectiveFrom: input.effectiveFrom,
        note: input.note,
        createdById: actor.id,
      },
    });
    await logActivity(
      { action: ACTIVITY_ACTIONS.PACKAGE_PRICE_ADDED, entityType: "HealthCheckPackage", entityId: input.packageId, actorUserId: actor.id, actorLabel: actor.name, metadata: { priceId: row.id, variant: input.variant, status: input.status } },
      tx,
    );
  });
}

export async function addFee(
  input: { channel: SalesChannel; amountGbp: number; status: PriceStatus; effectiveFrom: Date; agencyId: string | null },
  actor: Actor,
) {
  await prisma.$transaction(async (tx) => {
    const row = await tx.feeSchedule.create({
      data: { ...input, amountGbp: D(input.amountGbp.toFixed(2)), createdById: actor.id },
    });
    await logActivity(
      { action: ACTIVITY_ACTIONS.FEE_ADDED, entityType: "FeeSchedule", entityId: row.id, actorUserId: actor.id, actorLabel: actor.name, metadata: { channel: input.channel, status: input.status, agencyId: input.agencyId } },
      tx,
    );
  });
}

export async function addFxRate(input: { quote: string; rate: number; source: string; takenAt: Date }, actor: Actor) {
  await prisma.$transaction(async (tx) => {
    const row = await tx.fxRate.create({ data: { quote: input.quote, rate: D(input.rate.toFixed(4)), source: input.source, takenAt: input.takenAt } });
    await logActivity(
      { action: ACTIVITY_ACTIONS.FX_RATE_ADDED, entityType: "FxRate", entityId: row.id, actorUserId: actor.id, actorLabel: actor.name, metadata: { quote: input.quote } },
      tx,
    );
  });
}

export async function updatePackageTest(
  input: {
    testId: string;
    plainName: string;
    whatItTellsYou: string;
    preparation: string | null;
    typicalMinutes: number | null;
    needsFasting: boolean;
    doctorAdvisedOnly: boolean;
    ukPrivatePriceGbp: number | null;
    ukSourceName: string | null;
    ukSourceUrl: string | null;
    partnerPriceInr: number | null;
    inComparison: boolean;
  },
  actor: Actor,
) {
  const test = await prisma.packageTest.findUnique({ where: { id: input.testId }, select: { id: true, packageId: true } });
  if (!test) throw notFound("That test");
  const priceData = {
    ukPrivatePriceGbp: input.ukPrivatePriceGbp === null ? null : D(input.ukPrivatePriceGbp.toFixed(2)),
    ukSourceName: input.ukSourceName,
    ukSourceUrl: input.ukSourceUrl,
    partnerPriceInr: input.partnerPriceInr === null ? null : D(input.partnerPriceInr.toFixed(2)),
    inComparison: input.inComparison,
  };
  await prisma.$transaction(async (tx) => {
    await tx.packageTest.update({
      where: { id: test.id },
      data: {
        plainName: input.plainName,
        whatItTellsYou: input.whatItTellsYou,
        preparation: input.preparation,
        typicalMinutes: input.typicalMinutes,
        needsFasting: input.needsFasting,
        doctorAdvisedOnly: input.doctorAdvisedOnly,
        price: { upsert: { create: priceData, update: priceData } },
      },
    });
    await logActivity(
      { action: ACTIVITY_ACTIONS.PACKAGE_TEST_UPDATED, entityType: "HealthCheckPackage", entityId: test.packageId, actorUserId: actor.id, actorLabel: actor.name, metadata: { testId: test.id } },
      tx,
    );
  });
}

export async function addTestRule(
  input: { testId: string; sex: "ANY" | "MALE" | "FEMALE"; minAge: number | null; maxAge: number | null; historyFlag: string | null; note: string | null },
  actor: Actor,
) {
  const test = await prisma.packageTest.findUnique({ where: { id: input.testId }, select: { id: true, packageId: true } });
  if (!test) throw notFound("That test");
  if (input.minAge !== null && input.maxAge !== null && input.minAge > input.maxAge) {
    throw validation("The youngest age must not be above the oldest.", { minAge: ["Check the ages."] });
  }
  await prisma.$transaction(async (tx) => {
    await tx.packageTestRule.create({ data: input });
    await logActivity(
      { action: ACTIVITY_ACTIONS.PACKAGE_TEST_UPDATED, entityType: "HealthCheckPackage", entityId: test.packageId, actorUserId: actor.id, actorLabel: actor.name, metadata: { testId: test.id, rule: "added" } },
      tx,
    );
  });
}

export async function removeTestRule(ruleId: string, actor: Actor) {
  const rule = await prisma.packageTestRule.findUnique({ where: { id: ruleId }, select: { id: true, test: { select: { id: true, packageId: true } } } });
  if (!rule) throw notFound("That rule");
  await prisma.$transaction(async (tx) => {
    await tx.packageTestRule.delete({ where: { id: rule.id } });
    await logActivity(
      { action: ACTIVITY_ACTIONS.PACKAGE_TEST_UPDATED, entityType: "HealthCheckPackage", entityId: rule.test.packageId, actorUserId: actor.id, actorLabel: actor.name, metadata: { testId: rule.test.id, rule: "removed" } },
      tx,
    );
  });
}

export async function updateHealthDay(input: { id: string; title: string; description: string }, actor: Actor) {
  const day = await prisma.healthDayTemplate.findUnique({ where: { id: input.id }, select: { id: true, packageId: true } });
  if (!day) throw notFound("That health day");
  await prisma.$transaction(async (tx) => {
    await tx.healthDayTemplate.update({ where: { id: day.id }, data: { title: input.title, description: input.description } });
    await logActivity(
      { action: ACTIVITY_ACTIONS.PACKAGE_UPDATED, entityType: "HealthCheckPackage", entityId: day.packageId, actorUserId: actor.id, actorLabel: actor.name, metadata: { healthDayId: day.id } },
      tx,
    );
  });
}

export type WeekDay = { day: number; title: string; note: string | null; photo?: string | null; componentIds: string[] };

export async function saveWeekTemplate(
  input: { id: string | null; name: string; description: string; totalDays: number; healthStartDay: number; status: "ACTIVE" | "INACTIVE"; days: WeekDay[] },
  actor: Actor,
) {
  if (input.healthStartDay < 2 || input.healthStartDay + 2 > input.totalDays) {
    throw validation("The health days must fit after arrival day and before the last day.", {
      healthStartDay: [`Choose a day from 2 to ${Math.max(2, input.totalDays - 2)}.`],
    });
  }
  const ids = [...new Set(input.days.flatMap((d) => d.componentIds))];
  if (ids.length > 0) {
    const found = await prisma.component.findMany({ where: { id: { in: ids } }, select: { id: true, kind: true } });
    if (found.length !== ids.length) throw validation("One of the experiences no longer exists.", { days: ["Choose the experiences again."] });
    if (found.some((c) => c.kind === "HEALTH_CHECK" || c.kind === "CONSULTATION")) {
      throw validation("Sample weeks hold the non-health days only.", { days: ["Health check blocks and consultations are placed by the package, not a sample week."] });
    }
  }
  const healthDays = new Set([input.healthStartDay, input.healthStartDay + 1, input.healthStartDay + 2]);
  const days = input.days
    .filter((d) => d.day >= 1 && d.day <= input.totalDays && !healthDays.has(d.day) && (d.title || d.componentIds.length))
    .sort((a, b) => a.day - b.day);
  const data = { name: input.name, description: input.description, totalDays: input.totalDays, healthStartDay: input.healthStartDay, status: input.status, days };
  const row = await prisma.$transaction(async (tx) => {
    const saved = input.id
      ? await tx.weekTemplate.update({ where: { id: input.id }, data })
      : await tx.weekTemplate.create({ data });
    await logActivity(
      { action: ACTIVITY_ACTIONS.WEEK_TEMPLATE_SAVED, entityType: "WeekTemplate", entityId: saved.id, actorUserId: actor.id, actorLabel: actor.name, metadata: { days: days.length } },
      tx,
    );
    return saved;
  });
  return row;
}

export type WeekTemplateView = {
  id: string;
  name: string;
  description: string;
  totalDays: number;
  healthStartDay: number;
  days: (WeekDay & { components: { id: string; name: string; kind: string }[] })[];
};

/** Active sample weeks with their experiences resolved (inactive ones dropped). */
export async function loadWeekTemplates(opts: { includeInactive?: boolean } = {}): Promise<WeekTemplateView[]> {
  const rows = await prisma.weekTemplate.findMany({
    where: opts.includeInactive ? {} : { status: "ACTIVE" },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
  const ids = [...new Set(rows.flatMap((r) => (r.days as WeekDay[]).flatMap((d) => d.componentIds)))];
  const comps = new Map(
    (
      await prisma.component.findMany({
        where: { id: { in: ids }, status: "ACTIVE", vendor: { status: "ACTIVE" } },
        select: { id: true, name: true, kind: true },
      })
    ).map((c) => [c.id, c]),
  );
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    totalDays: r.totalDays,
    healthStartDay: r.healthStartDay,
    days: (r.days as WeekDay[]).map((d) => ({
      ...d,
      components: d.componentIds.map((id) => comps.get(id)).filter((c): c is NonNullable<typeof c> => Boolean(c)),
    })),
  }));
}
