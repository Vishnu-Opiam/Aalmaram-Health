import { Prisma } from "@prisma/client";
import { describe, expect, it } from "vitest";
import {
  buildInvoiceLines,
  invoiceNumber,
  invoiceStatus,
  mayTakePayment,
  mayVoid,
  outstanding,
  paymentSchedule,
  requiredBeforeBooking,
} from "@/domain/billing/invoice";
import { cancellationRefund, readCopiedTerms } from "@/domain/billing/cancellation";
import { invoiceLayout, wrap, type InvoiceForLayout } from "@/domain/billing/layout";
import { computeQuote } from "@/domain/quotes/quote";

const D = (v: string | number) => new Prisma.Decimal(v);
const day = (iso: string) => new Date(`${iso}T00:00:00Z`);

describe("invoice lines", () => {
  const breakdown = {
    travellers: [
      { variant: "FEMALE" as const, partnerCostGbp: "555.09", feeGbp: "500.00" },
      { variant: "CORE" as const, partnerCostGbp: "454.10", feeGbp: "500.00" },
      { variant: "CORE" as const, partnerCostGbp: "454.10", feeGbp: "500.00" },
    ],
    addOns: [{ itemId: "walk", gbp: "47.52" }],
    rates: { INR: "105.2000" },
  };
  const items = [{ id: "walk", title: "Kathakali evening", day: "6 Mar 2027", vendorId: "v2", vendorName: "Theatre (demo)", price: "5000", currency: "INR" }];
  const partner = { vendorId: "mv", vendorName: "MediVision (demo)" };

  it("itemises vendor costs at cost, groups travellers, and puts our fee on its own line", () => {
    const built = buildInvoiceLines({ breakdown, partner, items, expectedTotalGbp: "3010.81" });
    expect(built.problems).toEqual([]);
    expect(built.totalGbp.toString()).toBe("3010.81");
    expect(built.lines.map((l) => [l.kind, l.quantity, l.amountGbp.toString(), l.isPureAgentCost])).toEqual([
      ["PACKAGE_PARTNER_COST", 1, "555.09", true],
      ["PACKAGE_PARTNER_COST", 2, "908.2", true],
      ["ADDON_VENDOR_COST", 1, "47.52", true],
      ["FEE", 3, "1500", false],
    ]);
    const walk = built.lines[2];
    expect(walk.unitCostLocal?.toString()).toBe("5000");
    expect(walk.costCurrency).toBe("INR");
    expect(walk.description).toBe("Kathakali evening, 6 Mar 2027: Theatre (demo)");
  });

  it("refuses when the plan or the price no longer matches what was approved", () => {
    expect(buildInvoiceLines({ breakdown, partner, items: [], expectedTotalGbp: "2918.29" }).problems).toContain("The plan changed after the proposal was approved.");
    expect(buildInvoiceLines({ breakdown, partner, items, expectedTotalGbp: "3000" }).problems[0]).toMatch(/does not match/);
  });

  it("the quote rounds each add-on to the penny, so an invoice can itemise it exactly", () => {
    const q = computeQuote({
      variants: ["CORE"],
      partnerCostGbp: { CORE: "454.10" },
      feePerTravellerGbp: "500",
      addOns: [
        { id: "a", price: "1000", currency: "INR" },
        { id: "b", price: "1000", currency: "INR" },
      ],
      supplierLines: [],
      rates: { INR: "105.2" },
    });
    expect(q.addOnLines.map((l) => l.gbp.toString())).toEqual(["9.51", "9.51"]);
    expect(q.addOnsCostGbp.toString()).toBe("19.02");
  });
});

describe("deposit and balance", () => {
  const issuedAt = day("2027-01-10");
  it("takes the deposit now and the balance weeks before travel", () => {
    const s = paymentSchedule({ totalGbp: "2965.81", depositPercent: 30, balanceWeeksBeforeTravel: 6, travelStart: day("2027-04-01"), issuedAt });
    expect(s.map((r) => [r.kind, r.amountGbp.toString(), r.dueAt.toISOString().slice(0, 10)])).toEqual([
      ["DEPOSIT", "889.74", "2027-01-10"],
      ["BALANCE", "2076.07", "2027-02-18"],
    ]);
    expect(requiredBeforeBooking(s, issuedAt).toString()).toBe("889.74");
  });

  it("takes everything now when travel is too close, or the deposit is 100%", () => {
    for (const s of [
      paymentSchedule({ totalGbp: "1000", depositPercent: 30, balanceWeeksBeforeTravel: 6, travelStart: day("2027-02-01"), issuedAt }),
      paymentSchedule({ totalGbp: "1000", depositPercent: 100, balanceWeeksBeforeTravel: 6, travelStart: day("2027-06-01"), issuedAt }),
    ]) {
      expect(s).toHaveLength(1);
      expect(requiredBeforeBooking(s, issuedAt).toString()).toBe("1000");
    }
  });

  it("with no deposit, nothing is needed before booking", () => {
    const s = paymentSchedule({ totalGbp: "1000", depositPercent: 0, balanceWeeksBeforeTravel: 6, travelStart: day("2027-06-01"), issuedAt });
    expect(s.map((r) => r.kind)).toEqual(["BALANCE"]);
    expect(requiredBeforeBooking(s, issuedAt).toString()).toBe("0");
  });
});

describe("invoice status", () => {
  const total = D("1000");
  it("follows the money; void and credited are a person's action", () => {
    expect(invoiceStatus({ voided: false, creditedGbp: D(0), paidGbp: D(0), totalGbp: total })).toBe("ISSUED");
    expect(invoiceStatus({ voided: false, creditedGbp: D(0), paidGbp: D(300), totalGbp: total })).toBe("PART_PAID");
    expect(invoiceStatus({ voided: false, creditedGbp: D(0), paidGbp: D(1000), totalGbp: total })).toBe("PAID");
    expect(invoiceStatus({ voided: false, creditedGbp: D(200), paidGbp: D(1000), totalGbp: total })).toBe("CREDITED");
    expect(invoiceStatus({ voided: true, creditedGbp: D(0), paidGbp: D(0), totalGbp: total })).toBe("VOID");
    expect(outstanding({ totalGbp: total, creditedGbp: D(400), paidGbp: D(1000) }).toString()).toBe("-400");
  });

  it("only an unpaid invoice can be voided; only an open one takes payments", () => {
    expect(mayVoid("ISSUED")).toBe(true);
    for (const s of ["PART_PAID", "PAID", "VOID", "CREDITED"] as const) expect(mayVoid(s)).toBe(false);
    expect(mayTakePayment("PART_PAID")).toBe(true);
    for (const s of ["PAID", "VOID", "CREDITED"] as const) expect(mayTakePayment(s)).toBe(false);
  });

  it("numbers read PREFIX-YEAR-0001", () => {
    expect(invoiceNumber("AAL", 2027, 7)).toBe("AAL-2027-0007");
    expect(invoiceNumber("AAL", 2027, 12345)).toBe("AAL-2027-12345");
  });
});

describe("cancellation refunds", () => {
  const now = day("2027-03-01");
  const terms = { freeCancellationHours: 48, lateCancellationChargePercent: 50 };
  const booked = (startsAt: string, t = terms as typeof terms | null, status: "CONFIRMED" | "REQUESTED" | "PENDING" = "CONFIRMED") => ({
    status,
    startsAt: new Date(startsAt),
    terms: t,
  });

  it("refunds by each vendor's copied terms and explains every line", () => {
    const r = cancellationRefund(
      [
        { position: 1, kind: "PACKAGE_PARTNER_COST", description: "Health check", amountGbp: "555.09", booking: booked("2027-03-05T08:00:00Z") },
        { position: 2, kind: "ADDON_VENDOR_COST", description: "Walk", amountGbp: "40", booking: booked("2027-03-02T08:00:00Z") },
        { position: 3, kind: "ADDON_VENDOR_COST", description: "Boat", amountGbp: "80", booking: booked("2027-03-02T08:00:00Z", null) },
        { position: 4, kind: "ADDON_VENDOR_COST", description: "Dinner", amountGbp: "30", booking: booked("2027-03-02T08:00:00Z", terms, "PENDING") },
        { position: 5, kind: "FEE", description: "Fee", amountGbp: "500", booking: null },
      ],
      now,
    );
    expect(r.lines.map((l) => [l.refundGbp, l.reason])).toEqual([
      ["555.09", "Within the vendor's free cancellation period."],
      ["20.00", "The vendor keeps 50%."],
      ["0.00", "No cancellation terms on file: check with the vendor."],
      ["30.00", "Not booked with the vendor yet."],
      ["0.00", "Our fee is kept once booking has started."],
    ]);
    expect(r.totalGbp.toString()).toBe("605.09");
  });

  it("refunds everything, fee included, before any vendor was asked", () => {
    const r = cancellationRefund(
      [
        { position: 1, kind: "PACKAGE_PARTNER_COST", description: "Health check", amountGbp: "555.09", booking: null },
        { position: 2, kind: "FEE", description: "Fee", amountGbp: "500", booking: null },
      ],
      now,
    );
    expect(r.totalGbp.toString()).toBe("1055.09");
  });

  it("reads only numeric terms from the booking's copy", () => {
    expect(readCopiedTerms({ terms: "text", freeCancellationHours: 48, lateCancellationChargePercent: null })).toEqual({ freeCancellationHours: 48, lateCancellationChargePercent: null });
    expect(readCopiedTerms({ terms: "text only" })).toBeNull();
    expect(readCopiedTerms(null)).toBeNull();
  });
});

describe("the PDF layout", () => {
  const invoice: InvoiceForLayout = {
    kind: "INVOICE",
    number: "AAL-2027-0001",
    issuedAt: "10 January 2027",
    dueAt: "18 February 2027",
    creditsNumber: null,
    tripName: "Kerala week (demo)",
    company: { name: "Aal Care (demo)", address: "1 Example Street\nKochi", email: "accounts@aalcare.example" },
    billTo: { name: "Harbour & Hill Travel (demo)", lines: ["ABTA X0000", "GB"] },
    lines: [
      { kind: "PACKAGE_PARTNER_COST", description: "Preventive health check, female variant: MediVision (demo)", quantity: 1, unitCostLocal: null, costCurrency: null, unitAmountGbp: "555.09", amountGbp: "555.09" },
      { kind: "ADDON_VENDOR_COST", description: "Kathakali evening, 6 Mar 2027: Theatre (demo)", quantity: 1, unitCostLocal: "5000.00", costCurrency: "INR", unitAmountGbp: "47.52", amountGbp: "47.52" },
      { kind: "FEE", description: "Aal Care service fee, per traveller", quantity: 1, unitCostLocal: null, costCurrency: null, unitAmountGbp: "500.00", amountGbp: "500.00" },
    ],
    rates: { INR: "105.2000" },
    totalGbp: "1102.61",
    paidGbp: "330.78",
    creditedGbp: "0.00",
    outstandingGbp: "771.83",
    schedule: [
      { kind: "DEPOSIT", amountGbp: "330.78", dueAt: "10 January 2027" },
      { kind: "BALANCE", amountGbp: "771.83", dueAt: "18 February 2027" },
    ],
    howToPay: "Pay by bank transfer, quoting AAL-2027-0001 as the reference.\nSort code 00-00-00 (demo)",
  };

  it("lays out one page the same way every time", () => {
    const pages = invoiceLayout(invoice);
    expect(pages).toHaveLength(1);
    expect(pages).toMatchSnapshot();
  });

  it("runs onto more pages for long invoices, numbering each", () => {
    const many = { ...invoice, lines: Array.from({ length: 40 }, () => invoice.lines[1]) };
    const pages = invoiceLayout(many);
    expect(pages.length).toBeGreaterThan(1);
    const footers = pages.map((p) => p.at(-1));
    expect(footers.at(-1)).toMatchObject({ text: `AAL-2027-0001 · page ${pages.length} of ${pages.length}` });
    for (const p of pages) for (const s of p) if (s.op === "text") expect(s.y).toBeGreaterThan(0);
  });

  it("wraps on spaces", () => {
    expect(wrap("one two three four", 9)).toEqual(["one two", "three", "four"]);
  });
});
