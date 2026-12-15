import { Prisma, type PackageVariant, type PriceStatus } from "@prisma/client";

/**
 * Package money, all in `Decimal`.
 *
 * - The UK comparison: the same tests bought one by one from UK private
 *   providers (the "two numbers" on the site).
 * - MediVision's partner cost: its Indian list prices, and the international
 *   price per variant (PackagePrice), which is ASSUMED until MediVision sets it.
 * - Conversions go through a stored FxRate: one pound in the quote currency.
 */

type D = Prisma.Decimal;
const D = (v: Prisma.Decimal.Value) => new Prisma.Decimal(v);
const ZERO = D(0);

export type PricedTest = {
  sexOnly: "MALE" | "FEMALE" | null;
  inComparison: boolean;
  ukPrivatePriceGbp: D | null;
  partnerPriceInr: D | null;
};

/** The variant a test belongs to: a test whose every plain rule names one sex is that sex's extra. */
export function testSexOnly(rules: { sex: "ANY" | "MALE" | "FEMALE"; historyFlag: string | null }[]): "MALE" | "FEMALE" | null {
  const plain = rules.filter((r) => !r.historyFlag);
  if (plain.length === 0) return null;
  const sexes = new Set(plain.map((r) => r.sex));
  if (sexes.size === 1) {
    const [only] = [...sexes];
    if (only !== "ANY") return only;
  }
  return null;
}

function inVariant(test: PricedTest, variant: PackageVariant) {
  if (!test.inComparison) return false;
  if (test.sexOnly === null) return true;
  return variant === test.sexOnly;
}

export type VariantTotals = { variant: PackageVariant; ukGbp: D; partnerInr: D; tests: number };

/** UK and Indian-price totals per variant, over the tests in the comparison. */
export function variantTotals(tests: PricedTest[], variant: PackageVariant): VariantTotals {
  let ukGbp = ZERO;
  let partnerInr = ZERO;
  let count = 0;
  for (const t of tests) {
    if (!inVariant(t, variant)) continue;
    ukGbp = ukGbp.plus(t.ukPrivatePriceGbp ?? 0);
    partnerInr = partnerInr.plus(t.partnerPriceInr ?? 0);
    count++;
  }
  return { variant, ukGbp, partnerInr, tests: count };
}

/** Pounds for an amount in `quote` currency, at "one pound = rate quote". GBP passes through. */
export function toGbp(amount: Prisma.Decimal.Value, currency: string, rates: Record<string, Prisma.Decimal.Value>): D {
  if (currency === "GBP") return D(amount);
  const rate = rates[currency];
  if (rate === undefined) throw new Error(`No exchange rate for ${currency}.`);
  return D(amount).dividedBy(rate);
}

/** Rounded to whole pence, half up. */
export function pence(v: D): D {
  return v.toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}

/** The assumed international price: Indian price times a multiplier, in pounds. Planning only. */
export function assumedInternationalGbp(partnerInr: D, multiplier: number, inrPerGbp: Prisma.Decimal.Value): D {
  return partnerInr.times(multiplier).dividedBy(inrPerGbp);
}

export type EffectivePrice = { variant: PackageVariant; partnerCostGbp: D; status: PriceStatus; effectiveFrom: Date };

/** The price in force at `at` per variant: the latest row whose effectiveFrom is not in the future. */
export function priceInForce<T extends { variant: PackageVariant; effectiveFrom: Date }>(rows: T[], variant: PackageVariant, at = new Date()): T | null {
  let best: T | null = null;
  for (const r of rows) {
    if (r.variant !== variant || r.effectiveFrom > at) continue;
    if (!best || r.effectiveFrom > best.effectiveFrom) best = r;
  }
  return best;
}

/** The variant a traveller is quoted on. */
export function variantFor(sex: "MALE" | "FEMALE" | null | undefined): PackageVariant {
  return sex === "MALE" ? "MALE" : sex === "FEMALE" ? "FEMALE" : "CORE";
}

/**
 * Whether a price may be shown outside admin and the agency's own cost view:
 * only CONFIRMED prices ever reach the public site or a traveller-facing proposal.
 */
export function isPublishable(status: PriceStatus) {
  return status === "CONFIRMED";
}

/** "£2,560" style. Whole pounds when there are no pence. */
export function formatGbp(v: Prisma.Decimal.Value, opts: { pence?: boolean } = {}): string {
  const n = D(v);
  const showPence = opts.pence ?? !n.isInteger();
  return `£${Number(n.toFixed(showPence ? 2 : 0)).toLocaleString("en-GB", {
    minimumFractionDigits: showPence ? 2 : 0,
    maximumFractionDigits: showPence ? 2 : 0,
  })}`;
}

export function formatInr(v: Prisma.Decimal.Value): string {
  return `₹${Number(D(v).toFixed(0)).toLocaleString("en-IN")}`;
}
