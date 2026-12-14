import { Prisma, type PackageVariant } from "@prisma/client";
import { pence, toGbp } from "@/domain/health-check/pricing";

/**
 * The live price of a trip (AC4.5), in pounds. Framework-free and pure, so
 * every combination is unit-tested.
 *
 * - Package: the clinical partner's price for each traveller's variant.
 * - Fee: ours, per traveller, shown separately.
 * - Add-ons: catalogue items at vendor cost, converted at today's rate.
 * - Supplier lines: the agency books and pays these itself. They count in
 *   the agency's margin, never in what it owes us.
 *
 * `totalCostGbp` is what the agency (or a direct traveller) pays us.
 */

const D = (v: Prisma.Decimal.Value) => new Prisma.Decimal(v);
const sum = (values: Prisma.Decimal[]) => values.reduce((a, b) => a.plus(b), D(0));

export type QuoteInput = {
  variants: PackageVariant[];
  partnerCostGbp: Partial<Record<PackageVariant, Prisma.Decimal.Value>>;
  feePerTravellerGbp: Prisma.Decimal.Value;
  addOns: { id?: string; price: Prisma.Decimal.Value; currency: string }[];
  supplierLines: { costGbp: Prisma.Decimal.Value }[];
  /** One pound = rate[currency]. */
  rates: Record<string, Prisma.Decimal.Value>;
  sellPriceGbp?: Prisma.Decimal.Value | null;
};

export type QuoteLineTraveller = { variant: PackageVariant; partnerCostGbp: Prisma.Decimal; feeGbp: Prisma.Decimal };

export type Quote = {
  travellers: QuoteLineTraveller[];
  partnerCostGbp: Prisma.Decimal;
  feeGbp: Prisma.Decimal;
  addOnsCostGbp: Prisma.Decimal;
  /** Each add-on in pounds, rounded to the penny on its own so an invoice can itemise it exactly. */
  addOnLines: { id: string | undefined; gbp: Prisma.Decimal }[];
  supplierCostGbp: Prisma.Decimal;
  totalCostGbp: Prisma.Decimal;
  /** Everything the trip costs the agency, including its own suppliers. */
  allInCostGbp: Prisma.Decimal;
  sellPriceGbp: Prisma.Decimal | null;
  /** Agency only. Null until a selling price is set. */
  marginGbp: Prisma.Decimal | null;
  /** Reasons the quote cannot be used yet (missing package price, etc.). */
  problems: string[];
};

export function computeQuote(input: QuoteInput): Quote {
  const problems: string[] = [];
  if (input.variants.length === 0) problems.push("Add at least one traveller.");

  const travellers = input.variants.map((variant) => {
    const cost = input.partnerCostGbp[variant];
    if (cost === undefined) problems.push(`There is no package price for the ${variant.toLowerCase()} variant yet.`);
    return { variant, partnerCostGbp: pence(D(cost ?? 0)), feeGbp: pence(D(input.feePerTravellerGbp)) };
  });

  const addOnLines = input.addOns.map((a) => {
    try {
      return { id: a.id, gbp: pence(toGbp(a.price, a.currency, input.rates)) };
    } catch {
      problems.push(`There is no exchange rate for ${a.currency}.`);
      return { id: a.id, gbp: D(0) };
    }
  });
  const addOnsCostGbp = sum(addOnLines.map((a) => a.gbp));
  const partnerCostGbp = sum(travellers.map((t) => t.partnerCostGbp));
  const feeGbp = sum(travellers.map((t) => t.feeGbp));
  const supplierCostGbp = pence(sum(input.supplierLines.map((l) => D(l.costGbp))));
  const totalCostGbp = partnerCostGbp.plus(feeGbp).plus(addOnsCostGbp);
  const allInCostGbp = totalCostGbp.plus(supplierCostGbp);
  const sellPriceGbp = input.sellPriceGbp === undefined || input.sellPriceGbp === null ? null : pence(D(input.sellPriceGbp));

  return {
    travellers,
    partnerCostGbp,
    feeGbp,
    addOnsCostGbp,
    addOnLines,
    supplierCostGbp,
    totalCostGbp,
    allInCostGbp,
    sellPriceGbp,
    marginGbp: sellPriceGbp ? sellPriceGbp.minus(allInCostGbp) : null,
    problems: [...new Set(problems)],
  };
}

/** One variant per traveller: the lead traveller's from their sex, companions CORE unless chosen. */
export function defaultVariants(travellers: number, leadSex: "MALE" | "FEMALE" | null | undefined, chosen: PackageVariant[] = []): PackageVariant[] {
  const count = Math.max(1, Math.floor(travellers));
  return Array.from({ length: count }, (_, i) => chosen[i] ?? (i === 0 && leadSex ? leadSex : "CORE"));
}
