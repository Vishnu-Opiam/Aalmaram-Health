import { unstable_cache } from "next/cache";
import { claim } from "@/content/claims";
import { HEALTH_DAY_TEMPLATES, PACKAGE_DOCUMENT, PACKAGE_TESTS } from "@/domain/health-check/package-document";
import { formatGbp } from "@/domain/health-check/pricing";
import { siteHealthDays, siteTestTables, type SiteHealthDay, type SiteTables } from "@/domain/health-check/site-view";
import { logger } from "@/lib/logger";
import { feeInForce, healthDaysOf, loadPackage, loadWeekTemplates, packageMoney } from "./health-check-package";

/**
 * What the public site reads about the package (AC2.9). Cached and revalidated
 * so the site stays static. When the database cannot be reached (a build with
 * no database, an outage) the site falls back to the package document, the
 * same source the package was seeded from, so a page never fails to render.
 */

/** Admin saves revalidate this tag, so the site shows a change on its next request. */
export const SITE_PACKAGE_TAG = "site-package";

export type SiteWeek = {
  name: string;
  description: string;
  totalDays: number;
  healthStartDay: number;
  days: { day: number; title: string; text: string; photo: string | null }[];
};

export type SitePackage = {
  tables: SiteTables;
  healthDays: SiteHealthDay[];
  /** Both numbers or neither: shown only once our price and fee are confirmed. */
  prices: { ours: string; uk: string } | null;
  /** Active sample weeks; null means none are set up, so the page keeps its own. */
  weeks: SiteWeek[] | null;
  source: "database" | "document";
};

function fromDocument(): SitePackage {
  const ours = claim("healthCheckPrice");
  const uk = claim("ukComparisonTotal");
  return {
    tables: siteTestTables(PACKAGE_TESTS.map((t) => ({ ...t, doctorAdvisedOnly: t.doctorAdvisedOnly ?? false, rules: (t.rules ?? []).map((r) => ({ sex: r.sex ?? "ANY", minAge: r.minAge ?? null, maxAge: r.maxAge ?? null, historyFlag: r.historyFlag ?? null, note: r.note ?? null })) }))),
    healthDays: siteHealthDays(HEALTH_DAY_TEMPLATES),
    prices: ours && uk ? { ours, uk } : null,
    weeks: null,
    source: "document",
  };
}

async function fromDatabase(): Promise<SitePackage> {
  const pkg = await loadPackage();
  if (!pkg || pkg.status !== "ACTIVE") return fromDocument();
  const [fee, weeks] = await Promise.all([feeInForce("DIRECT"), loadWeekTemplates()]);
  const core = packageMoney(pkg).find((m) => m.variant === "CORE");
  const confirmed = core?.price?.status === "CONFIRMED" && fee?.status === "CONFIRMED";
  return {
    tables: siteTestTables(pkg.tests),
    healthDays: siteHealthDays(
      pkg.healthDayPlans.map((d) => ({ ...d, items: healthDaysOf({ healthDayPlans: [d] })[0].items })),
    ),
    prices:
      confirmed && core?.price && fee
        ? { ours: `From ${formatGbp(core.price.partnerCostGbp.add(fee.amountGbp), { pence: false })}`, uk: formatGbp(core.ukGbp, { pence: false }) }
        : null,
    weeks: weeks.length
      ? weeks.map((w) => ({
          name: w.name,
          description: w.description,
          totalDays: w.totalDays,
          healthStartDay: w.healthStartDay,
          days: w.days.map((d) => ({
            day: d.day,
            title: d.title || d.components[0]?.name || `Day ${d.day}`,
            text: d.note ?? d.components.map((c) => c.name).join(", "),
            photo: d.photo ?? null,
          })),
        }))
      : null,
    source: "database",
  };
}

/** Uncached, for tests and callers outside a Next request. */
export async function buildSitePackage(): Promise<SitePackage> {
  try {
    return await fromDatabase();
  } catch (error) {
    logger.warn("site.package_fallback", { reason: error instanceof Error ? error.name : "unknown" });
    return fromDocument();
  }
}

export const loadSitePackage = unstable_cache(
  buildSitePackage,
  ["site-package", PACKAGE_DOCUMENT.code],
  { revalidate: 300, tags: [SITE_PACKAGE_TAG] },
);
