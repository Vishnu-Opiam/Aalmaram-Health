import { Prisma, type InvoiceLineKind, type InvoiceStatus, type PackageVariant, type PaymentScheduleKind } from "@prisma/client";
import { pence } from "@/domain/health-check/pricing";

/**
 * Invoices (AC6), framework-free. Model B: the agency (or a direct traveller)
 * pays us once in GBP; vendor costs are itemised at actual cost and our fee
 * is its own line. Agency supplier lines never appear: the agency pays those.
 */

const D = (v: Prisma.Decimal.Value) => new Prisma.Decimal(v);
const sum = (values: Prisma.Decimal[]) => values.reduce((a, b) => a.plus(b), D(0));

/** The quote as frozen when the proposal was shared (`TripQuote.breakdown`). */
export type FrozenBreakdown = {
  travellers: { variant: PackageVariant; partnerCostGbp: string; feeGbp: string }[];
  addOns: { itemId: string; gbp: string }[];
  rates: Record<string, string>;
};

export type InvoiceLineDraft = {
  kind: InvoiceLineKind;
  description: string;
  vendorId: string | null;
  itineraryItemId: string | null;
  quantity: number;
  unitCostLocal: Prisma.Decimal | null;
  costCurrency: string | null;
  unitAmountGbp: Prisma.Decimal;
  amountGbp: Prisma.Decimal;
  isPureAgentCost: boolean;
};

const VARIANT = { CORE: "Core", MALE: "Male", FEMALE: "Female" } as const;

export function buildInvoiceLines(input: {
  breakdown: FrozenBreakdown;
  partner: { vendorId: string; vendorName: string } | null;
  items: { id: string; title: string; day: string; vendorId: string; vendorName: string; price: Prisma.Decimal.Value; currency: string }[];
  expectedTotalGbp: Prisma.Decimal.Value;
}): { lines: InvoiceLineDraft[]; totalGbp: Prisma.Decimal; problems: string[] } {
  const problems: string[] = [];
  const lines: InvoiceLineDraft[] = [];

  // One line per variant and price, so two travellers on the same variant read "2 × £…".
  const grouped = new Map<string, { variant: PackageVariant; unit: Prisma.Decimal; count: number }>();
  for (const t of input.breakdown.travellers) {
    const key = `${t.variant}:${t.partnerCostGbp}`;
    const g = grouped.get(key) ?? { variant: t.variant, unit: D(t.partnerCostGbp), count: 0 };
    g.count += 1;
    grouped.set(key, g);
  }
  for (const g of grouped.values()) {
    lines.push({
      kind: "PACKAGE_PARTNER_COST",
      description: `Preventive health check, ${VARIANT[g.variant].toLowerCase()} variant${input.partner ? `: ${input.partner.vendorName}` : ""}`,
      vendorId: input.partner?.vendorId ?? null,
      itineraryItemId: null,
      quantity: g.count,
      unitCostLocal: null,
      costCurrency: null,
      unitAmountGbp: g.unit,
      amountGbp: g.unit.times(g.count),
      isPureAgentCost: true,
    });
  }

  const items = new Map(input.items.map((i) => [i.id, i]));
  for (const a of input.breakdown.addOns) {
    const item = items.get(a.itemId);
    if (!item) {
      problems.push("The plan changed after the proposal was approved.");
      continue;
    }
    const gbp = D(a.gbp);
    lines.push({
      kind: "ADDON_VENDOR_COST",
      description: `${item.title}, ${item.day}: ${item.vendorName}`,
      vendorId: item.vendorId,
      itineraryItemId: item.id,
      quantity: 1,
      unitCostLocal: item.currency === "GBP" ? null : D(item.price),
      costCurrency: item.currency === "GBP" ? null : item.currency,
      unitAmountGbp: gbp,
      amountGbp: gbp,
      isPureAgentCost: true,
    });
  }
  if (input.breakdown.addOns.length !== input.items.length) problems.push("The plan changed after the proposal was approved.");

  const fees = new Map<string, number>();
  for (const t of input.breakdown.travellers) fees.set(t.feeGbp, (fees.get(t.feeGbp) ?? 0) + 1);
  for (const [unit, count] of fees) {
    if (D(unit).isZero()) continue;
    lines.push({
      kind: "FEE",
      description: "Aal Care service fee, per traveller",
      vendorId: null,
      itineraryItemId: null,
      quantity: count,
      unitCostLocal: null,
      costCurrency: null,
      unitAmountGbp: D(unit),
      amountGbp: D(unit).times(count),
      isPureAgentCost: false,
    });
  }

  const totalGbp = sum(lines.map((l) => l.amountGbp));
  if (!totalGbp.equals(D(input.expectedTotalGbp))) problems.push("The invoice does not match the approved price. Share a new proposal.");
  if (totalGbp.lte(0)) problems.push("There is nothing to invoice.");
  return { lines, totalGbp, problems: [...new Set(problems)] };
}

// ------------------------------------------------------------------ schedule

const DAY_MS = 86_400_000;

/**
 * Deposit now, balance N weeks before travel (AC6.3). Too close to travel for
 * that, or a 100% deposit: everything now. A 0% deposit: everything at the
 * balance date.
 */
export function paymentSchedule(input: {
  totalGbp: Prisma.Decimal.Value;
  depositPercent: number;
  balanceWeeksBeforeTravel: number;
  travelStart: Date;
  issuedAt: Date;
}): { kind: PaymentScheduleKind; amountGbp: Prisma.Decimal; dueAt: Date }[] {
  const total = D(input.totalGbp);
  const balanceDue = new Date(input.travelStart.getTime() - input.balanceWeeksBeforeTravel * 7 * DAY_MS);
  if (balanceDue <= input.issuedAt || input.depositPercent >= 100) return [{ kind: "BALANCE", amountGbp: total, dueAt: input.issuedAt }];
  if (input.depositPercent <= 0) return [{ kind: "BALANCE", amountGbp: total, dueAt: balanceDue }];
  const deposit = pence(total.times(input.depositPercent).dividedBy(100));
  return [
    { kind: "DEPOSIT", amountGbp: deposit, dueAt: input.issuedAt },
    { kind: "BALANCE", amountGbp: total.minus(deposit), dueAt: balanceDue },
  ];
}

/** What must be paid before booking starts: every instalment due at issue. */
export function requiredBeforeBooking(schedule: { amountGbp: Prisma.Decimal; dueAt: Date }[], issuedAt: Date): Prisma.Decimal {
  return sum(schedule.filter((s) => s.dueAt.getTime() <= issuedAt.getTime()).map((s) => s.amountGbp));
}

// ------------------------------------------------------------------ status

/** Status follows the money; VOID and CREDITED are set by a person's action. */
export function invoiceStatus(input: { voided: boolean; creditedGbp: Prisma.Decimal; paidGbp: Prisma.Decimal; totalGbp: Prisma.Decimal }): InvoiceStatus {
  if (input.voided) return "VOID";
  if (input.creditedGbp.gt(0)) return "CREDITED";
  if (input.paidGbp.gte(input.totalGbp)) return "PAID";
  if (input.paidGbp.gt(0)) return "PART_PAID";
  return "ISSUED";
}

/** Still owed; negative means we owe the payer a refund. */
export function outstanding(input: { totalGbp: Prisma.Decimal; creditedGbp: Prisma.Decimal; paidGbp: Prisma.Decimal }) {
  return input.totalGbp.minus(input.creditedGbp).minus(input.paidGbp);
}

/** A person may void only an invoice nobody has paid or credited; a credit note is the way back from anything else. */
export const mayVoid = (status: InvoiceStatus) => status === "ISSUED";
export const mayTakePayment = (status: InvoiceStatus) => status === "ISSUED" || status === "PART_PAID";

export const invoiceNumber = (prefix: string, year: number, sequence: number) => `${prefix}-${year}-${String(sequence).padStart(4, "0")}`;

export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
  ISSUED: "Unpaid",
  PART_PAID: "Part paid",
  PAID: "Paid",
  VOID: "Void",
  CREDITED: "Credited",
};
