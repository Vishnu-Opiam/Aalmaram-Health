import { pageRequest } from "@/domain/shared/pagination";
import { Prisma } from "@prisma/client";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createAdmin, prisma, resetDatabase } from "./helpers";

const mail = vi.hoisted(() => ({
  invites: [] as { link: string }[],
  invoices: [] as { to: string; number: string; kind: string; link: string }[],
  cancelled: [] as { to: string }[],
}));
vi.mock("@/lib/services/notifications", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/services/notifications")>()),
  sendAgencyInvite: async (i: { link: string }) => void mail.invites.push(i),
  sendProposalConfirmedNotice: async () => true,
  sendInvoiceIssuedNotice: async (i: { to: string; number: string; kind: string; link: string }) => (mail.invoices.push(i), true),
  sendTripCancelledNotice: async (i: { to: string }) => (mail.cancelled.push(i), true),
  sendTripReadyNotice: async () => true,
}));

const session = vi.hoisted(() => ({ agency: null as null | { agencyUserId: string; issuedAt: number } }));
vi.mock("@/lib/auth/session", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/auth/session")>()),
  readAgencySession: async () => session.agency,
}));

const billing = await import("@/lib/services/billing");
const ops = await import("@/lib/services/operations");
const { paymentProvider } = await import("@/lib/payments");
const { requireAgencyUser } = await import("@/lib/auth/guards");
const agencyPdf = await import("@/app/agency/(portal)/billing/[id]/pdf/route");

async function signIn(agencyUserId: string) {
  session.agency = { agencyUserId, issuedAt: Math.floor(Date.now() / 1000) + 1 };
  return requireAgencyUser({ allowBeforeAgreement: true });
}
const { activeAgency, approvedTrip } = (await import("./fixtures")).agencyTripFixture({ signIn, lastInvite: () => mail.invites.at(-1)!.link });

const SETTINGS = {
  depositPercent: 30,
  balanceWeeksBeforeTravel: 6,
  invoicePrefix: "AAL",
  companyName: "Aal Care (demo)",
  companyAddress: "1 Example Street\nKochi",
  companyEmail: "accounts@aalcare.example",
  bankDetails: "Sort code 00-00-00 (demo)",
  status: "ASSUMED" as const,
};

const today = () => new Date();
const year = new Date().getUTCFullYear();

describe("invoices and payments (integration)", () => {
  let staff: { id: string; name: string };

  beforeEach(async () => {
    await resetDatabase();
    for (const list of Object.values(mail)) list.length = 0;
    session.agency = null;
    const admin = await createAdmin();
    staff = { id: admin.id, name: admin.name };
  });

  afterAll(async () => {
    await resetDatabase();
    await prisma.$disconnect();
  });

  it("issues one itemised invoice from the approved quote, never for the agency's own suppliers, and later fee changes leave it alone", async () => {
    const { a, trip } = await approvedTrip(staff);
    await expect(billing.issueInvoice(trip.id, staff)).rejects.toThrow(/Billing settings/);
    await billing.updateBillingSettings(SETTINGS, staff);

    const issued = await billing.issueInvoice(trip.id, staff);
    expect(issued.number).toBe(`AAL-${year}-0001`);
    const quote = await prisma.tripQuote.findFirstOrThrow({ where: { tripId: trip.id, supersededAt: null } });
    expect(issued.totalGbp.equals(quote.totalCostGbp)).toBe(true);

    const view = (await billing.loadInvoice(issued.id, { agencyId: a.agency.id }))!;
    expect(view.billTo).toBe("AGENCY");
    expect(view.billToSnapshot.name).toBe("Harbour (demo)");
    expect(view.lines.map((l) => l.kind)).toEqual(["PACKAGE_PARTNER_COST", "ADDON_VENDOR_COST", "FEE"]);
    expect(view.lines.find((l) => l.kind === "FEE")!.isPureAgentCost).toBe(false);
    expect(JSON.stringify(view)).not.toContain("Stay (demo)");
    expect(view.schedule.map((s) => s.kind)).toEqual(["DEPOSIT", "BALANCE"]);
    expect(view.schedule[0].amountGbp.toString()).toBe(issued.totalGbp.times(0.3).toDecimalPlaces(2).toString());
    expect(view.howToPay).toContain(issued.number);
    expect(view.howToPay).toContain("Sort code 00-00-00 (demo)");
    expect(mail.invoices).toMatchObject([{ number: issued.number, kind: "INVOICE", link: expect.stringContaining(`/agency/billing/${issued.id}`) }]);

    // Settings and fees change later; the issued invoice keeps what it printed.
    await prisma.feeSchedule.create({ data: { channel: "AGENCY", amountGbp: new Prisma.Decimal("999"), effectiveFrom: new Date(Date.now() - 1000) } });
    await billing.updateBillingSettings({ ...SETTINGS, depositPercent: 50, companyName: "Renamed Ltd (demo)" }, staff);
    const again = (await billing.loadInvoice(issued.id, { staff: true }))!;
    expect(again.totalGbp.equals(issued.totalGbp)).toBe(true);
    expect(again.company.name).toBe("Aal Care (demo)");
    expect(again.schedule[0].amountGbp.equals(view.schedule[0].amountGbp)).toBe(true);

    await expect(billing.issueInvoice(trip.id, staff)).rejects.toThrow(/already has an invoice/);
    await billing.voidInvoice(issued.id, staff);
    const second = await billing.issueInvoice(trip.id, staff);
    expect(second.number).toBe(`AAL-${year}-0002`); // the void one keeps its number: no gaps, no reuse
  });

  it("numbers invoices without gaps, even when issued at the same moment or rolled back", async () => {
    const taken = await Promise.all(Array.from({ length: 12 }, () => prisma.$transaction((tx) => billing.nextInvoiceSequence(tx, 2031))));
    expect(taken.sort((x, y) => x - y)).toEqual(Array.from({ length: 12 }, (_, i) => i + 1));
    await expect(
      prisma.$transaction(async (tx) => {
        await billing.nextInvoiceSequence(tx, 2031);
        throw new Error("rolled back");
      }),
    ).rejects.toThrow("rolled back");
    expect(await prisma.$transaction((tx) => billing.nextInvoiceSequence(tx, 2031))).toBe(13);
  });

  it("starts booking by itself once the deposit is in; partial and excess payments are handled", async () => {
    const { trip } = await approvedTrip(staff);
    await billing.updateBillingSettings(SETTINGS, staff);
    await ops.assignCaseManager(trip.id, { caseManagerId: staff.id, assistantIds: [] }, staff);
    await expect(ops.startBooking(trip.id, staff)).rejects.toThrow(/Issue the invoice/);

    const invoice = await billing.issueInvoice(trip.id, staff);
    await expect(ops.startBooking(trip.id, staff)).rejects.toThrow(/deposit/);
    const deposit = (await prisma.paymentSchedule.findFirstOrThrow({ where: { invoiceId: invoice.id, kind: "DEPOSIT" } })).amountGbp;

    const first = await billing.recordPayment(invoice.id, { amountGbp: "100", method: "BANK_TRANSFER", receivedAt: today(), provider: "manual", providerReference: null }, staff);
    expect(first.bookingStarted).toBe(false);
    expect((await prisma.invoice.findUniqueOrThrow({ where: { id: invoice.id } })).status).toBe("PART_PAID");
    expect(await billing.depositState(trip.id)).toBe("due");

    const rest = await billing.recordPayment(invoice.id, { amountGbp: deposit.minus(100), method: "BANK_TRANSFER", receivedAt: today(), provider: "manual", providerReference: null }, staff);
    expect(rest.bookingStarted).toBe(true);
    expect((await prisma.trip.findUniqueOrThrow({ where: { id: trip.id } })).status).toBe("BOOKING");
    expect(await prisma.booking.count({ where: { itineraryItem: { itinerary: { tripId: trip.id } } } })).toBe(5);

    await expect(
      billing.recordPayment(invoice.id, { amountGbp: invoice.totalGbp, method: "BANK_TRANSFER", receivedAt: today(), provider: "manual", providerReference: null }, staff),
    ).rejects.toMatchObject({ code: "VALIDATION" });
    await billing.recordPayment(invoice.id, { amountGbp: invoice.totalGbp.minus(deposit), method: "CARD", receivedAt: today(), provider: "manual", providerReference: null }, staff);
    expect((await prisma.invoice.findUniqueOrThrow({ where: { id: invoice.id } })).status).toBe("PAID");
    await expect(billing.voidInvoice(invoice.id, staff)).rejects.toMatchObject({ code: "CONFLICT" });

    const log = await prisma.activityLog.findMany({ where: { action: "payment.recorded" } });
    expect(log).toHaveLength(3);
  });

  it("lets an admin start booking before the deposit, on the record", async () => {
    const { trip } = await approvedTrip(staff);
    await ops.assignCaseManager(trip.id, { caseManagerId: staff.id, assistantIds: [] }, staff);
    await billing.setDepositWaived(trip.id, true, staff);
    expect(await billing.depositState(trip.id)).toBe("waived");
    await ops.startBooking(trip.id, staff);
    expect(await prisma.activityLog.count({ where: { action: "trip.deposit_gate_overridden", entityId: trip.id, actorUserId: staff.id } })).toBe(1);
    await expect(billing.setDepositWaived(trip.id, false, staff)).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("payment providers: manual gives bank instructions; a fake provider's confirmation counts once and starts booking as the case manager", async () => {
    const manual = paymentProvider("manual");
    expect(manual.instructions({ invoiceNumber: "AAL-2027-0001", bankDetails: "Sort code (demo)" })).toMatch(/AAL-2027-0001[\s\S]*Sort code \(demo\)/);
    expect(await manual.begin({ invoiceNumber: "AAL-2027-0001", amountGbp: "10" })).toBeNull();

    const { trip } = await approvedTrip(staff);
    await billing.updateBillingSettings({ ...SETTINGS, depositPercent: 100 }, staff);
    await ops.assignCaseManager(trip.id, { caseManagerId: staff.id, assistantIds: [] }, staff);
    const invoice = await billing.issueInvoice(trip.id, staff);
    const started = await paymentProvider("fake").begin({ invoiceNumber: invoice.number, amountGbp: invoice.totalGbp.toFixed(2) });
    const confirm = () =>
      billing.recordPayment(invoice.id, { amountGbp: invoice.totalGbp, method: "CARD", receivedAt: today(), provider: "fake", providerReference: started!.providerReference }, null);
    const once = await confirm();
    const twice = await confirm();
    expect(once.bookingStarted).toBe(true);
    expect(twice.duplicate).toBe(true);
    expect(await prisma.payment.count({ where: { invoiceId: invoice.id } })).toBe(1);
    expect((await prisma.trip.findUniqueOrThrow({ where: { id: trip.id } })).status).toBe("BOOKING");
  });

  it("cancels a whole trip: refund from copied terms, a credit note, bookings cancelled, the refund paid out of client money", async () => {
    const { a, trip } = await approvedTrip(staff);
    await prisma.vendor.update({ where: { name: "MediVision (demo)" }, data: { freeCancellationHours: 48, lateCancellationChargePercent: 50 } });
    await billing.updateBillingSettings({ ...SETTINGS, depositPercent: 100 }, staff);
    await ops.assignCaseManager(trip.id, { caseManagerId: staff.id, assistantIds: [] }, staff);
    const invoice = await billing.issueInvoice(trip.id, staff);
    await billing.recordPayment(invoice.id, { amountGbp: invoice.totalGbp, method: "BANK_TRANSFER", receivedAt: today(), provider: "manual", providerReference: null }, staff);

    const bookings = await prisma.booking.findMany({ where: { itineraryItem: { itinerary: { tripId: trip.id } } }, include: { itineraryItem: true } });
    for (const b of bookings) {
      await ops.setBookingStatusForItem(b.itineraryItemId, "REQUESTED", staff);
      await ops.setBookingStatusForItem(b.itineraryItemId, "CONFIRMED", staff);
    }
    // MediVision's terms were copied when booking started, so later changes do not count.
    await prisma.vendor.update({ where: { name: "MediVision (demo)" }, data: { freeCancellationHours: 0, lateCancellationChargePercent: 100 } });

    const quote = await billing.quoteCancellation(trip.id, staff);
    const lines = (await prisma.cancellationQuote.findUniqueOrThrow({ where: { id: quote.id } })).lines as { description: string; refundGbp: string; reason: string }[];
    const partner = await prisma.invoiceLine.findFirstOrThrow({ where: { invoiceId: invoice.id, kind: "PACKAGE_PARTNER_COST" } });
    expect(lines.map((l) => l.reason)).toEqual([
      "Within the vendor's free cancellation period.",
      "No cancellation terms on file: check with the vendor.",
      "Our fee is kept once booking has started.",
    ]);
    expect(quote.totalGbp.equals(partner.amountGbp)).toBe(true);
    expect((await prisma.trip.findUniqueOrThrow({ where: { id: trip.id } })).status).toBe("READY"); // nothing changes until approved

    const { creditNote } = await billing.decideCancellation(quote.id, true, staff);
    expect(creditNote!.number).toBe(`AAL-${year}-0002`);
    expect((await prisma.trip.findUniqueOrThrow({ where: { id: trip.id } })).status).toBe("CANCELLED");
    expect(await prisma.booking.count({ where: { itineraryItem: { itinerary: { tripId: trip.id } }, status: { not: "CANCELLED" } } })).toBe(0);
    expect(await prisma.task.count({ where: { tripId: trip.id, kind: "OTHER", doneAt: null } })).toBe(bookings.length);
    await expect(billing.decideCancellation(quote.id, true, staff)).rejects.toMatchObject({ code: "CONFLICT" });

    const original = (await billing.loadInvoice(invoice.id, { agencyId: a.agency.id }))!;
    expect(original.status).toBe("CREDITED");
    expect(original.outstandingGbp.negated().equals(partner.amountGbp)).toBe(true); // a refund is due
    expect(mail.invoices.map((m) => m.kind)).toEqual(["INVOICE", "CREDIT_NOTE"]);
    expect(mail.cancelled).toHaveLength(1);

    await expect(
      billing.recordMoneyOut(trip.id, { kind: "REFUND", vendorId: null, amountGbp: invoice.totalGbp.plus(1), paidAt: today(), reference: null }, staff),
    ).rejects.toMatchObject({ code: "VALIDATION" });
    await billing.recordMoneyOut(trip.id, { kind: "REFUND", vendorId: null, amountGbp: partner.amountGbp, paidAt: today(), reference: "REF-1" }, staff);
    const report = await billing.clientMoneyReport();
    const row = report.rows.find((r) => r.id === trip.id)!;
    expect(row.receivedGbp.equals(invoice.totalGbp)).toBe(true);
    expect(row.refundedGbp.equals(partner.amountGbp)).toBe(true);
    expect(row.heldGbp.equals(invoice.totalGbp.minus(partner.amountGbp))).toBe(true);
    expect(report.totals.heldGbp.equals(row.heldGbp)).toBe(true);
  });

  it("an agency sees and downloads only its own invoices", async () => {
    const { a, trip } = await approvedTrip(staff);
    await billing.updateBillingSettings(SETTINGS, staff);
    const invoice = await billing.issueInvoice(trip.id, staff);
    const other = await activeAgency("Other (demo)", "owner@other.test", staff);

    expect(await billing.listInvoices({ agencyId: other.agency.id })).toEqual([]);
    expect(await billing.loadInvoice(invoice.id, { agencyId: other.agency.id })).toBeNull();
    expect((await billing.listInvoices({ agencyId: a.agency.id })).map((i) => i.id)).toEqual([invoice.id]);
    // Paged as the billing pages ask (ACX.6): a page request goes straight in.
    expect((await billing.listInvoices({ agencyId: a.agency.id }, pageRequest("1"))).map((i) => i.id)).toEqual([invoice.id]);
    expect(await billing.listInvoices({ agencyId: a.agency.id }, pageRequest("2", 1))).toEqual([]);

    const get = () => agencyPdf.GET(new Request("http://localhost/x"), { params: Promise.resolve({ id: invoice.id }) });
    session.agency = { agencyUserId: other.user.id, issuedAt: Math.floor(Date.now() / 1000) + 1 };
    expect((await get()).status).toBe(404);
    session.agency = { agencyUserId: a.user.id, issuedAt: Math.floor(Date.now() / 1000) + 1 };
    const res = await get();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/pdf");
    expect(res.headers.get("content-disposition")).toContain(`${invoice.number}.pdf`);
    expect(Buffer.from(await res.arrayBuffer()).subarray(0, 5).toString()).toBe("%PDF-");
    session.agency = null;
    expect((await get()).status).toBe(404);
  });
});
