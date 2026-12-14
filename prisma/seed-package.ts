/**
 * The Aal Care Preventive Health Check: package, tests, rules, comparison
 * prices, health-day timetables, the clinical partner's health-day components,
 * the assumed MediVision price, the assumed fee and the FX rate the document
 * uses. All from src/domain/health-check/package-document.ts.
 *
 * Create-only: if the package already exists nothing is touched, so staff
 * edits in /admin/health-check are never overwritten (production builds run
 * this on every deploy, like the partner import).
 *
 *   npm run package:seed                    local database only
 *   npm run package:seed -- --yes-remote     any other database (a human's call)
 *   npm run build                            runs it with --on-vercel-production
 */
import { Prisma, PrismaClient } from "@prisma/client";
import { config } from "dotenv";
import {
  HEALTH_DAY_COMPONENTS,
  HEALTH_DAY_TEMPLATES,
  PACKAGE_DOCUMENT,
  PACKAGE_TESTS,
  PACKAGE_VARIANTS,
} from "../src/domain/health-check/package-document";
import { assumedInternationalGbp, pence, testSexOnly, variantTotals } from "../src/domain/health-check/pricing";

const D = (v: Prisma.Decimal.Value) => new Prisma.Decimal(v);

/** The clinical partner: the demo record locally, the imported real partner in production. */
async function findClinicalPartner(prisma: PrismaClient) {
  return (
    (await prisma.vendor.findFirst({ where: { name: { equals: "MediVision (demo)", mode: "insensitive" } } })) ??
    (await prisma.vendor.findFirst({ where: { name: { equals: "Medivision", mode: "insensitive" } } }))
  );
}

async function healthCheckCatalogue(prisma: PrismaClient) {
  const module = await prisma.module.upsert({
    where: { name: "Health & Medical" },
    update: {},
    create: { name: "Health & Medical", sortOrder: 0 },
  });
  return prisma.catalogue.upsert({
    where: { moduleId_name: { moduleId: module.id, name: "Health check" } },
    update: {},
    create: { moduleId: module.id, name: "Health check", sortOrder: 3, description: "The health-day blocks of the Aal Care Preventive Health Check." },
  });
}

export async function seedPackage(prisma: PrismaClient, opts: { log?: (m: string) => void } = {}) {
  const log = opts.log ?? (() => {});
  const existing = await prisma.healthCheckPackage.findUnique({ where: { code: PACKAGE_DOCUMENT.code }, select: { id: true } });
  if (existing) {
    log("  package: exists, left as staff keep it");
    return existing;
  }

  const partner = await findClinicalPartner(prisma);
  if (partner) {
    // MediVision is named everywhere by design; consent is part of the partnership.
    await prisma.vendor.update({ where: { id: partner.id }, data: { listingConsentAt: partner.listingConsentAt ?? new Date() } });
    const catalogue = await healthCheckCatalogue(prisma);
    for (const c of HEALTH_DAY_COMPONENTS) {
      await prisma.component.upsert({
        where: { vendorId_name: { vendorId: partner.id, name: c.name } },
        update: {},
        create: {
          vendorId: partner.id,
          catalogueId: catalogue.id,
          name: c.name,
          kind: "HEALTH_CHECK",
          tags: ["health check", "package"],
          price: D(0),
          currency: "GBP",
          costStatus: "CONFIRMED",
          durationMinutes: c.durationMinutes,
          clientFacingDescription: c.text,
          whatsIncluded: "Included in the Aal Care Preventive Health Check",
          source: "Package document, 10 Dec 2026",
        },
      });
    }
  }

  const listedAt = new Date(`${PACKAGE_DOCUMENT.partnerPriceSource.listedAt}T00:00:00Z`);
  const pkg = await prisma.$transaction(async (tx) => {
    const created = await tx.healthCheckPackage.create({
      data: {
        code: PACKAGE_DOCUMENT.code,
        name: PACKAGE_DOCUMENT.name,
        status: "ACTIVE",
        healthDays: PACKAGE_DOCUMENT.healthDays,
        summary: PACKAGE_DOCUMENT.summary,
        clinicalPartnerVendorId: partner?.id ?? null,
      },
    });
    for (const [i, t] of PACKAGE_TESTS.entries()) {
      await tx.packageTest.create({
        data: {
          packageId: created.id,
          name: t.name,
          plainName: t.plainName,
          whatItTellsYou: t.whatItTellsYou,
          tier: t.tier,
          area: t.area,
          place: t.place,
          typicalMinutes: t.typicalMinutes ?? null,
          preparation: t.preparation ?? null,
          needsFasting: t.needsFasting ?? false,
          doctorAdvisedOnly: t.doctorAdvisedOnly ?? false,
          sortOrder: i,
          rules: {
            create: (t.rules ?? []).map((r) => ({
              sex: r.sex ?? "ANY",
              minAge: r.minAge ?? null,
              maxAge: r.maxAge ?? null,
              historyFlag: r.historyFlag ?? null,
              note: r.note ?? null,
            })),
          },
          price: t.price
            ? {
                create: {
                  ukPrivatePriceGbp: t.price.ukGbp !== undefined ? D(t.price.ukGbp) : null,
                  ukSourceName: t.price.ukSource?.name ?? null,
                  ukSourceUrl: t.price.ukSource?.url ?? null,
                  partnerPriceInr: t.price.inr !== undefined ? D(t.price.inr) : null,
                  partnerPriceListedAt: t.price.inr !== undefined ? listedAt : null,
                  partnerSourceUrl: t.price.inr !== undefined ? PACKAGE_DOCUMENT.partnerPriceSource.url : null,
                  inComparison: t.price.inComparison ?? false,
                },
              }
            : undefined,
        },
      });
    }
    for (const d of HEALTH_DAY_TEMPLATES) {
      await tx.healthDayTemplate.create({
        data: { packageId: created.id, dayNumber: d.dayNumber, title: d.title, description: d.description, items: d.items },
      });
    }

    const priced = PACKAGE_TESTS.map((t) => ({
      sexOnly: testSexOnly((t.rules ?? []).map((r) => ({ sex: r.sex ?? "ANY", historyFlag: r.historyFlag ?? null }))),
      inComparison: t.price?.inComparison ?? false,
      ukPrivatePriceGbp: t.price?.ukGbp !== undefined ? D(t.price.ukGbp) : null,
      partnerPriceInr: t.price?.inr !== undefined ? D(t.price.inr) : null,
    }));
    for (const variant of PACKAGE_VARIANTS) {
      const totals = variantTotals(priced, variant);
      await tx.packagePrice.create({
        data: {
          packageId: created.id,
          variant,
          partnerCostGbp: pence(assumedInternationalGbp(totals.partnerInr, PACKAGE_DOCUMENT.assumedInternationalMultiplier, PACKAGE_DOCUMENT.fx.rate)),
          status: "ASSUMED",
          effectiveFrom: listedAt,
          note: `Assumed: MediVision's Indian price x${PACKAGE_DOCUMENT.assumedInternationalMultiplier}. Not their price.`,
        },
      });
    }
    return created;
  });

  if ((await prisma.feeSchedule.count()) === 0) {
    await prisma.feeSchedule.createMany({
      data: (["DIRECT", "AGENCY"] as const).map((channel) => ({
        channel,
        amountGbp: D(PACKAGE_DOCUMENT.assumedFeeGbp),
        status: "ASSUMED" as const,
        effectiveFrom: listedAt,
      })),
    });
  }
  if ((await prisma.fxRate.count({ where: { quote: "INR" } })) === 0) {
    await prisma.fxRate.create({
      data: { quote: "INR", rate: D(PACKAGE_DOCUMENT.fx.rate), source: PACKAGE_DOCUMENT.fx.source, takenAt: new Date(`${PACKAGE_DOCUMENT.fx.takenAt}T00:00:00Z`) },
    });
  }
  if ((await prisma.fxRate.count({ where: { quote: "EUR" } })) === 0) {
    // The old site's orientation rate (€1 ≈ £0.86); demo components are still priced in euros.
    await prisma.fxRate.create({
      data: { quote: "EUR", rate: D("1.1628"), source: "Orientation rate used on the pre-pivot site (EUR 1 = GBP 0.86)", takenAt: listedAt },
    });
  }
  log(`  package: ${PACKAGE_TESTS.length} tests, clinical partner ${partner ? partner.name : "not found (link it in admin)"}`);
  return pkg;
}

// ---------------------------------------------------------------- CLI

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);

async function cli() {
  config({ path: ".env", quiet: true });
  const onVercelProduction = process.argv.includes("--on-vercel-production");
  if (onVercelProduction && process.env.VERCEL_ENV !== "production") {
    console.log("Package seed skipped: not a Vercel production build.");
    return;
  }
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set.");
  const host = new URL(url).hostname;
  if (!LOCAL_HOSTS.has(host) && !process.argv.includes("--yes-remote") && !onVercelProduction) {
    throw new Error(`Refusing to seed ${host}: pass --yes-remote to write to a non-local database.`);
  }
  const prisma = new PrismaClient();
  try {
    await seedPackage(prisma, { log: console.log });
  } finally {
    await prisma.$disconnect();
  }
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("prisma/seed-package.ts")) {
  cli().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
