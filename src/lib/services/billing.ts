import "server-only";
import { Prisma, type InvoiceKind, type MoneyOutKind, type PaymentMethod } from "@prisma/client";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { conflict, notFound, validation } from "@/lib/errors";
import { paymentProvider, type PaymentProviderName } from "@/lib/payments";
import { ACTIVITY_ACTIONS, logActivity } from "@/lib/services/activity-log";
import { loadPackage } from "@/lib/services/health-check-package";
import { sendInvoiceIssuedNotice, sendTripCancelledNotice } from "@/lib/services/notifications";
import { agencyInbox, startBooking, type Staff } from "@/lib/services/operations";
import {
  buildInvoiceLines,
  invoiceNumber,
  invoiceStatus,
  mayTakePayment,
  mayVoid,
  outstanding,
  paymentSchedule,
  requiredBeforeBooking,
  type FrozenBreakdown,
} from "@/domain/billing/invoice";
import { cancellationRefund, readCopiedTerms, type CancelLine, type CancelResult } from "@/domain/billing/cancellation";
import { bookingBlocker } from "@/domain/bookings/ops";
import { assertTransition } from "@/domain/trips/status";
import { formatShortDate } from "@/domain/shared/dates";

/**
 * Money (AC6): invoices from the approved quote, deposit and balance,
 * payments, the deposit gate on booking, whole-trip cancellation with a
 * credit note, and the client-money report. Every figure printed on an
 * invoice is copied at issue.
 */

const D = (v: Prisma.Decimal.Value) => new Prisma.Decimal(v);
const ZERO = D(0);
type Tx = Prisma.TransactionClient;

function audit(actor: Staff | null) {
  return actor ? { actorUserId: actor.id, actorLabel: actor.name } : { actorLabel: "Payment provider" };
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

export async function loadBillingSettings() {
  return prisma.billingSettings.findUnique({ where: { id: "default" } });
}

export type BillingSettingsInput = {
  depositPercent: number;
  balanceWeeksBeforeTravel: number;
  invoicePrefix: string;
  companyName: string;
  companyAddress: string;
  companyEmail: string;
  bankDetails: string;
  status: "ASSUMED" | "CONFIRMED";
};

/** Changing settings never alters an issued invoice: each one copied what it printed. */
export async function updateBillingSettings(input: BillingSettingsInput, actor: Staff) {
  await prisma.billingSettings.upsert({ where: { id: "default" }, create: { id: "default", ...input }, update: input });
  await logActivity({
    action: ACTIVITY_ACTIONS.BILLING_SETTINGS_UPDATED,
    entityType: "BillingSettings",
    entityId: "default",
    ...audit(actor),
    metadata: { depositPercent: input.depositPercent, balanceWeeksBeforeTravel: input.balanceWeeksBeforeTravel, status: input.status },
  });
}

// ---------------------------------------------------------------------------
// The deposit gate (AC6.3)
// ---------------------------------------------------------------------------

const ACTIVE_INVOICE = { kind: "INVOICE" as const, status: { notIn: ["VOID" as const] } };

async function paidOn(invoiceId: string, db: Tx | typeof prisma = prisma) {
  const agg = await db.payment.aggregate({ where: { invoiceId }, _sum: { amountGbp: true } });
  return agg._sum.amountGbp ?? ZERO;
}

async function creditedOn(invoiceId: string, db: Tx | typeof prisma = prisma) {
  const agg = await db.invoice.aggregate({ where: { creditsInvoiceId: invoiceId, status: { not: "VOID" } }, _sum: { totalGbp: true } });
  return agg._sum.totalGbp ?? ZERO;
}

export type DepositState = "no-invoice" | "due" | "paid" | "waived";

export async function depositState(tripId: string): Promise<DepositState> {
  const trip = await prisma.trip.findUnique({ where: { id: tripId }, select: { depositWaivedAt: true } });
  if (trip?.depositWaivedAt) return "waived";
  const invoice = await prisma.invoice.findFirst({
    where: { tripId, ...ACTIVE_INVOICE },
    orderBy: { issuedAt: "desc" },
    select: { id: true, issuedAt: true, schedule: { select: { amountGbp: true, dueAt: true } } },
  });
  if (!invoice) return "no-invoice";
  return (await paidOn(invoice.id)).gte(requiredBeforeBooking(invoice.schedule, invoice.issuedAt)) ? "paid" : "due";
}

/** An admin lets booking start before the deposit lands (or takes that back). Audited. */
export async function setDepositWaived(tripId: string, waived: boolean, actor: Staff) {
  const trip = await prisma.trip.findUnique({ where: { id: tripId }, select: { status: true } });
  if (!trip) throw notFound("That trip");
  if (trip.status !== "AWAITING_PAYMENT") throw conflict("The deposit rule only matters before booking starts.");
  await prisma.trip.update({
    where: { id: tripId },
    data: waived ? { depositWaivedAt: new Date(), depositWaivedById: actor.id } : { depositWaivedAt: null, depositWaivedById: null },
  });
  await logActivity({ action: ACTIVITY_ACTIONS.DEPOSIT_GATE_OVERRIDDEN, entityType: "Trip", entityId: tripId, ...audit(actor), metadata: { waived } });
}

// ---------------------------------------------------------------------------
// Numbering (AC6.1)
// ---------------------------------------------------------------------------

/**
 * The next number for the year, taken inside the issuing transaction: the
 * row lock serialises concurrent issues and a rollback returns the number,
 * so the sequence has no gaps.
 */
export async function nextInvoiceSequence(tx: Tx, year: number): Promise<number> {
  const rows = await tx.$queryRaw<{ last: number }[]>`
    INSERT INTO "InvoiceCounter" ("year", "last") VALUES (${year}, 1)
    ON CONFLICT ("year") DO UPDATE SET "last" = "InvoiceCounter"."last" + 1
    RETURNING "last"`;
  return rows[0].last;
}

// ---------------------------------------------------------------------------
// Issuing (AC6.2)
// ---------------------------------------------------------------------------

const INVOICEABLE = ["AWAITING_PAYMENT", "BOOKING", "READY", "IN_PROGRESS"] as const;

export async function issueInvoice(tripId: string, actor: Staff, now = new Date()) {
  const [trip, settings, pkg] = await Promise.all([
    prisma.trip.findUnique({
      where: { id: tripId },
      select: {
        id: true,
        name: true,
        status: true,
        startDate: true,
        agencyId: true,
        client: { select: { id: true, name: true, email: true, country: true } },
        agency: { select: { name: true, tradingName: true, abtaNumber: true, country: true } },
        proposals: {
          where: { status: "APPROVED" },
          orderBy: { approvedAt: "desc" },
          take: 1,
          select: { quote: { select: { id: true, totalCostGbp: true, breakdown: true } } },
        },
        itinerary: {
          select: {
            items: {
              where: { source: "CATALOGUE" },
              orderBy: { startsAt: "asc" },
              select: { id: true, startsAt: true, customTitle: true, price: true, currency: true, component: { select: { name: true, vendor: { select: { id: true, name: true } } } } },
            },
          },
        },
      },
    }),
    loadBillingSettings(),
    loadPackage(),
  ]);
  if (!trip) throw notFound("That trip");
  if (!(INVOICEABLE as readonly string[]).includes(trip.status)) throw conflict("A trip is invoiced once its plan is approved.");
  if (!settings) throw conflict("Fill in Billing settings (company details, deposit) before issuing invoices.");
  const quote = trip.proposals[0]?.quote;
  if (!quote) throw conflict("This trip has no approved proposal to invoice.");
  if (!quote.breakdown) throw conflict("This proposal was shared before invoicing existed. Share a new proposal for the traveller to confirm.");
  if (await prisma.invoice.count({ where: { tripId, ...ACTIVE_INVOICE } })) throw conflict("This trip already has an invoice. Void it first to issue a new one.");

  const partnerVendor = pkg?.clinicalPartnerVendorId
    ? await prisma.vendor.findUnique({ where: { id: pkg.clinicalPartnerVendorId }, select: { id: true, name: true } })
    : null;
  const built = buildInvoiceLines({
    breakdown: quote.breakdown as FrozenBreakdown,
    partner: partnerVendor ? { vendorId: partnerVendor.id, vendorName: partnerVendor.name } : null,
    items: (trip.itinerary?.items ?? []).map((i) => ({
      id: i.id,
      title: i.customTitle ?? i.component.name,
      day: formatShortDate(i.startsAt),
      vendorId: i.component.vendor.id,
      vendorName: i.component.vendor.name,
      price: i.price ?? 0,
      currency: i.currency,
    })),
    expectedTotalGbp: quote.totalCostGbp,
  });
  if (built.problems.length) throw conflict(built.problems[0]);

  const schedule = paymentSchedule({
    totalGbp: built.totalGbp,
    depositPercent: settings.depositPercent,
    balanceWeeksBeforeTravel: settings.balanceWeeksBeforeTravel,
    travelStart: trip.startDate,
    issuedAt: now,
  });
  const billToSnapshot = trip.agency
    ? {
        name: trip.agency.name,
        lines: [trip.agency.tradingName, trip.agency.abtaNumber ? `ABTA ${trip.agency.abtaNumber}` : null, trip.agency.country].filter(Boolean),
      }
    : { name: trip.client.name, lines: [trip.client.email, trip.client.country].filter(Boolean) };
  const companySnapshot = { name: settings.companyName, address: settings.companyAddress, email: settings.companyEmail, bankDetails: settings.bankDetails };
  const year = now.getUTCFullYear();

  const invoice = await prisma.$transaction(async (tx) => {
    const sequence = await nextInvoiceSequence(tx, year);
    return tx.invoice.create({
      data: {
        number: invoiceNumber(settings.invoicePrefix, year, sequence),
        year,
        sequence,
        tripId,
        quoteId: quote.id,
        billTo: trip.agencyId ? "AGENCY" : "CLIENT",
        agencyId: trip.agencyId,
        clientId: trip.client.id,
        billToSnapshot,
        companySnapshot,
        rates: (quote.breakdown as FrozenBreakdown).rates,
        totalGbp: built.totalGbp,
        issuedAt: now,
        dueAt: schedule[schedule.length - 1].dueAt,
        issuedById: actor.id,
        lines: { create: built.lines.map((l, i) => ({ ...l, position: i + 1 })) },
        schedule: { create: schedule },
      },
      select: { id: true, number: true, totalGbp: true },
    });
  });

  await logActivity({
    action: ACTIVITY_ACTIONS.INVOICE_ISSUED,
    entityType: "Invoice",
    entityId: invoice.id,
    ...audit(actor),
    metadata: { tripId, number: invoice.number, lines: built.lines.length },
  });
  await notifyBilling({ agencyId: trip.agencyId, clientId: trip.client.id }, { id: invoice.id, number: invoice.number, kind: "INVOICE" }, trip.name);
  return invoice;
}

/** The agency's inbox, or a direct traveller's own email with a link into their portal (AC7.5). */
async function notifyBilling(billed: { agencyId: string | null; clientId: string }, invoice: { id: string; number: string; kind: InvoiceKind }, tripName: string) {
  const base = env().APP_URL.replace(/\/$/, "");
  if (billed.agencyId) {
    const to = await agencyInbox(billed.agencyId);
    if (to) await sendInvoiceIssuedNotice({ to, number: invoice.number, tripName, kind: invoice.kind, link: `${base}/agency/billing/${invoice.id}` });
    return;
  }
  const client = await prisma.client.findUnique({ where: { id: billed.clientId }, select: { email: true } });
  if (client?.email) await sendInvoiceIssuedNotice({ to: client.email, number: invoice.number, tripName, kind: invoice.kind, link: `${base}/trip/invoices/${invoice.id}` });
}

export async function voidInvoice(invoiceId: string, actor: Staff) {
  const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId }, select: { status: true, kind: true, number: true } });
  if (!invoice) throw notFound("That invoice");
  if (invoice.kind !== "INVOICE" || !mayVoid(invoice.status)) throw conflict("Only an unpaid invoice can be voided. Use a cancellation and credit note instead.");
  const moved = await prisma.invoice.updateMany({ where: { id: invoiceId, status: "ISSUED" }, data: { status: "VOID", voidedAt: new Date() } });
  if (moved.count === 0) throw conflict("This invoice changed meanwhile. Reload and try again.");
  await logActivity({ action: ACTIVITY_ACTIONS.INVOICE_VOIDED, entityType: "Invoice", entityId: invoiceId, ...audit(actor), metadata: { number: invoice.number } });
}

// ---------------------------------------------------------------------------
// Payments (AC6.4)
// ---------------------------------------------------------------------------

export type PaymentInput = {
  amountGbp: Prisma.Decimal.Value;
  method: PaymentMethod;
  receivedAt: Date;
  provider: PaymentProviderName;
  providerReference: string | null;
};

/**
 * Records money received: by staff (manual) or a provider's confirmation
 * (actor null). Idempotent on the provider's reference. Once the deposit is
 * in, booking starts by itself if nothing else blocks it.
 */
export async function recordPayment(invoiceId: string, input: PaymentInput, actor: Staff | null) {
  const amount = D(input.amountGbp);
  if (amount.lte(0)) throw validation("Enter the amount received.", { amountGbp: ["Enter an amount above zero."] });
  if (input.providerReference) {
    const seen = await prisma.payment.findUnique({
      where: { provider_providerReference: { provider: input.provider, providerReference: input.providerReference } },
      select: { id: true },
    });
    if (seen) return { paymentId: seen.id, bookingStarted: false, duplicate: true };
  }

  const result = await prisma.$transaction(async (tx) => {
    // Locks the invoice so two payments cannot both fit the same balance.
    await tx.$queryRaw`SELECT "id" FROM "Invoice" WHERE "id" = ${invoiceId} FOR UPDATE`;
    const invoice = await tx.invoice.findUnique({ where: { id: invoiceId }, select: { id: true, kind: true, status: true, totalGbp: true, tripId: true } });
    if (!invoice || invoice.kind !== "INVOICE") throw notFound("That invoice");
    if (!mayTakePayment(invoice.status)) throw conflict("This invoice is not open for payment.");
    const [paid, credited] = await Promise.all([paidOn(invoice.id, tx), creditedOn(invoice.id, tx)]);
    const owed = outstanding({ totalGbp: invoice.totalGbp, creditedGbp: credited, paidGbp: paid });
    if (amount.gt(owed)) throw validation(`That is more than the £${owed.toFixed(2)} still owed.`, { amountGbp: [`At most £${owed.toFixed(2)}.`] });
    const payment = await tx.payment.create({
      data: { invoiceId, amountGbp: amount, method: input.method, provider: input.provider, providerReference: input.providerReference, receivedAt: input.receivedAt, recordedById: actor?.id ?? null },
      select: { id: true },
    });
    await tx.invoice.update({
      where: { id: invoiceId },
      data: { status: invoiceStatus({ voided: false, creditedGbp: credited, paidGbp: paid.plus(amount), totalGbp: invoice.totalGbp }) },
    });
    return { paymentId: payment.id, tripId: invoice.tripId };
  });

  await logActivity({ action: ACTIVITY_ACTIONS.PAYMENT_RECORDED, entityType: "Payment", entityId: result.paymentId, ...audit(actor), metadata: { invoiceId, provider: input.provider } });

  let bookingStarted = false;
  const trip = await prisma.trip.findUnique({
    where: { id: result.tripId },
    select: { status: true, caseManagerId: true, caseManager: { select: { id: true, name: true } }, itinerary: { select: { confirmedAt: true, _count: { select: { items: true } } } } },
  });
  // A provider's confirmation has no person behind it: the case manager starts booking.
  const by = actor ?? trip?.caseManager ?? null;
  if (trip && by && (await depositState(result.tripId)) === "paid") {
    const blocker = bookingBlocker({
      status: trip.status,
      caseManagerId: trip.caseManagerId,
      confirmed: trip.itinerary?.confirmedAt != null,
      items: trip.itinerary?._count.items ?? 0,
      deposit: "paid",
    });
    if (!blocker) {
      await startBooking(result.tripId, by);
      bookingStarted = true;
    }
  }
  return { paymentId: result.paymentId, bookingStarted, duplicate: false };
}

// ---------------------------------------------------------------------------
// Cancellation (AC6.6)
// ---------------------------------------------------------------------------

async function openInvoiceFor(tripId: string) {
  return prisma.invoice.findFirst({
    where: { tripId, kind: "INVOICE", status: { in: ["ISSUED", "PART_PAID", "PAID"] } },
    orderBy: { issuedAt: "desc" },
    select: { id: true, number: true, lines: { orderBy: { position: "asc" } } },
  });
}

/** Works out the refund from the terms copied onto each booking. Nothing changes until a person approves. */
export async function quoteCancellation(tripId: string, actor: Staff, now = new Date()) {
  const trip = await prisma.trip.findUnique({ where: { id: tripId }, select: { status: true } });
  if (!trip) throw notFound("That trip");
  assertTransition(trip.status, "CANCELLED");
  if (trip.status === "CANCELLED") throw conflict("This trip is already cancelled.");
  const invoice = await openInvoiceFor(tripId);
  if (!invoice) throw conflict("There is no open invoice. Void any unpaid invoice and cancel the trip from its status instead.");

  const bookings = await prisma.booking.findMany({
    where: { itineraryItem: { itinerary: { tripId } } },
    select: { status: true, cancellationTermsSnapshot: true, itineraryItem: { select: { id: true, startsAt: true, source: true } } },
    orderBy: { itineraryItem: { startsAt: "asc" } },
  });
  const asBooking = (b: (typeof bookings)[number] | undefined) =>
    b ? { status: b.status, startsAt: b.itineraryItem.startsAt, terms: readCopiedTerms(b.cancellationTermsSnapshot) } : null;
  const firstHealth = bookings.find((b) => b.itineraryItem.source === "PACKAGE");
  const lines: CancelLine[] = invoice.lines.map((l) => ({
    position: l.position,
    kind: l.kind,
    description: l.description,
    amountGbp: l.amountGbp,
    booking:
      l.kind === "PACKAGE_PARTNER_COST"
        ? asBooking(firstHealth)
        : l.itineraryItemId
          ? asBooking(bookings.find((b) => b.itineraryItem.id === l.itineraryItemId))
          : null,
  }));
  const result = cancellationRefund(lines, now);

  const quote = await prisma.$transaction(async (tx) => {
    await tx.cancellationQuote.updateMany({ where: { tripId, status: "PROPOSED" }, data: { status: "DISCARDED", decidedAt: now, decidedById: actor.id } });
    return tx.cancellationQuote.create({
      data: { tripId, invoiceId: invoice.id, computedAt: now, lines: result.lines, totalGbp: result.totalGbp },
      select: { id: true, totalGbp: true },
    });
  });
  await logActivity({ action: ACTIVITY_ACTIONS.CANCELLATION_QUOTED, entityType: "Trip", entityId: tripId, ...audit(actor), metadata: { quoteId: quote.id } });
  return quote;
}

/**
 * Approving cancels the trip and its open bookings, issues a credit note for
 * the refundable amount and gives the case manager a task per vendor to tell.
 * Nothing is sent to vendors automatically.
 */
export async function decideCancellation(quoteId: string, approve: boolean, actor: Staff, now = new Date()) {
  const quote = await prisma.cancellationQuote.findUnique({
    where: { id: quoteId },
    select: {
      id: true,
      status: true,
      tripId: true,
      lines: true,
      totalGbp: true,
      invoice: { select: { id: true, status: true, billTo: true, agencyId: true, clientId: true, billToSnapshot: true, companySnapshot: true, rates: true, quoteId: true } },
      trip: { select: { name: true, status: true, agencyId: true, caseManagerId: true } },
    },
  });
  if (!quote) throw notFound("That cancellation");
  if (quote.status !== "PROPOSED") throw conflict("This cancellation was already decided.");
  if (!approve) {
    await prisma.cancellationQuote.update({ where: { id: quoteId }, data: { status: "DISCARDED", decidedAt: now, decidedById: actor.id } });
    await logActivity({ action: ACTIVITY_ACTIONS.CANCELLATION_DECIDED, entityType: "Trip", entityId: quote.tripId, ...audit(actor), metadata: { approved: false } });
    return { creditNote: null };
  }
  assertTransition(quote.trip.status, "CANCELLED");
  if (!["ISSUED", "PART_PAID", "PAID"].includes(quote.invoice.status)) throw conflict("The invoice changed meanwhile. Work out the cancellation again.");

  const refundLines = (quote.lines as CancelResult[]).filter((l) => D(l.refundGbp).gt(0));
  const settings = await loadBillingSettings();
  if (!settings) throw conflict("Fill in Billing settings before issuing a credit note.");
  const year = now.getUTCFullYear();

  const creditNote = await prisma.$transaction(async (tx) => {
    const decided = await tx.cancellationQuote.updateMany({ where: { id: quoteId, status: "PROPOSED" }, data: { status: "APPROVED", decidedAt: now, decidedById: actor.id } });
    if (decided.count === 0) throw conflict("This cancellation was already decided.");
    const moved = await tx.trip.updateMany({ where: { id: quote.tripId, status: quote.trip.status }, data: { status: "CANCELLED" } });
    if (moved.count === 0) throw conflict("This trip changed meanwhile. Reload and try again.");

    const open = await tx.booking.findMany({
      where: { itineraryItem: { itinerary: { tripId: quote.tripId } }, status: { in: ["PENDING", "REQUESTED", "CONFIRMED"] } },
      select: { id: true, status: true },
    });
    for (const b of open) {
      await tx.booking.update({ where: { id: b.id }, data: { status: "CANCELLED", events: { create: { type: "CANCELLED", actorUserId: actor.id } } } });
      if (b.status !== "PENDING") {
        await tx.task.create({ data: { tripId: quote.tripId, bookingId: b.id, assigneeId: quote.trip.caseManagerId, kind: "OTHER", dueAt: new Date(now.getTime() + 86_400_000), note: "Tell the vendor the trip is cancelled." } });
      }
    }
    await tx.task.updateMany({ where: { tripId: quote.tripId, doneAt: null, kind: { not: "OTHER" } }, data: { doneAt: now } });

    if (refundLines.length === 0) return null;
    const sequence = await nextInvoiceSequence(tx, year);
    const total = refundLines.reduce((a, l) => a.plus(l.refundGbp), ZERO);
    const note = await tx.invoice.create({
      data: {
        number: invoiceNumber(settings.invoicePrefix, year, sequence),
        year,
        sequence,
        kind: "CREDIT_NOTE",
        tripId: quote.tripId,
        quoteId: quote.invoice.quoteId,
        creditsInvoiceId: quote.invoice.id,
        billTo: quote.invoice.billTo,
        agencyId: quote.invoice.agencyId,
        clientId: quote.invoice.clientId,
        billToSnapshot: quote.invoice.billToSnapshot as Prisma.InputJsonValue,
        companySnapshot: quote.invoice.companySnapshot as Prisma.InputJsonValue,
        rates: quote.invoice.rates as Prisma.InputJsonValue,
        totalGbp: total,
        status: "CREDITED",
        issuedAt: now,
        dueAt: now,
        issuedById: actor.id,
        lines: {
          create: refundLines.map((l, i) => ({
            position: i + 1,
            kind: "ADJUSTMENT" as const,
            description: `Cancellation: ${l.description}`,
            quantity: 1,
            unitAmountGbp: D(l.refundGbp),
            amountGbp: D(l.refundGbp),
            isPureAgentCost: true,
          })),
        },
      },
      select: { id: true, number: true },
    });
    await tx.invoice.update({ where: { id: quote.invoice.id }, data: { status: "CREDITED" } });
    return note;
  });

  await logActivity({ action: ACTIVITY_ACTIONS.CANCELLATION_DECIDED, entityType: "Trip", entityId: quote.tripId, ...audit(actor), metadata: { approved: true } });
  await logActivity({ action: ACTIVITY_ACTIONS.TRIP_STATUS_CHANGED, entityType: "Trip", entityId: quote.tripId, ...audit(actor), metadata: { from: quote.trip.status, to: "CANCELLED" } });
  if (creditNote) {
    await logActivity({ action: ACTIVITY_ACTIONS.CREDIT_NOTE_ISSUED, entityType: "Invoice", entityId: creditNote.id, ...audit(actor), metadata: { number: creditNote.number, credits: quote.invoice.id } });
    await notifyBilling({ agencyId: quote.trip.agencyId, clientId: quote.invoice.clientId }, { id: creditNote.id, number: creditNote.number, kind: "CREDIT_NOTE" }, quote.trip.name);
  }
  if (quote.trip.agencyId) {
    const to = await agencyInbox(quote.trip.agencyId);
    if (to) await sendTripCancelledNotice({ to, tripName: quote.trip.name, link: `${env().APP_URL}/agency/billing` });
  }
  return { creditNote };
}

// ---------------------------------------------------------------------------
// Client money (AC6.7)
// ---------------------------------------------------------------------------

export async function recordMoneyOut(
  tripId: string,
  input: { kind: MoneyOutKind; vendorId: string | null; amountGbp: Prisma.Decimal.Value; paidAt: Date; reference: string | null },
  actor: Staff,
) {
  const amount = D(input.amountGbp);
  if (amount.lte(0)) throw validation("Enter the amount paid out.", { amountGbp: ["Enter an amount above zero."] });
  if (input.kind === "VENDOR_PAYMENT" && !input.vendorId) throw validation("Choose the vendor paid.", { vendorId: ["Choose a vendor."] });
  const row = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Trip" WHERE "id" = ${tripId} FOR UPDATE`;
    const ledger = await tripLedger(tripId, tx);
    if (!ledger) throw notFound("That trip");
    if (amount.gt(ledger.heldGbp)) throw validation(`Only £${ledger.heldGbp.toFixed(2)} is held for this trip.`, { amountGbp: [`At most £${ledger.heldGbp.toFixed(2)}.`] });
    return tx.moneyOut.create({
      data: { tripId, kind: input.kind, vendorId: input.kind === "REFUND" ? null : input.vendorId, amountGbp: amount, paidAt: input.paidAt, reference: input.reference, recordedById: actor.id },
      select: { id: true },
    });
  });
  await logActivity({ action: ACTIVITY_ACTIONS.MONEY_OUT_RECORDED, entityType: "MoneyOut", entityId: row.id, ...audit(actor), metadata: { tripId, kind: input.kind } });
  return row;
}

/** Received, paid to vendors, refunded and still held, for one trip. */
async function tripLedger(tripId: string, db: Tx | typeof prisma = prisma) {
  const [received, out] = await Promise.all([
    db.payment.aggregate({ where: { invoice: { tripId } }, _sum: { amountGbp: true } }),
    db.moneyOut.groupBy({ by: ["kind"], where: { tripId }, _sum: { amountGbp: true } }),
  ]);
  const of = (k: MoneyOutKind) => out.find((o) => o.kind === k)?._sum.amountGbp ?? ZERO;
  const receivedGbp = received._sum.amountGbp ?? ZERO;
  const vendorPaidGbp = of("VENDOR_PAYMENT");
  const refundedGbp = of("REFUND");
  return { receivedGbp, vendorPaidGbp, refundedGbp, heldGbp: receivedGbp.minus(vendorPaidGbp).minus(refundedGbp) };
}

/**
 * Every trip with money in or out (AC6.7). Supports keeping client money in a
 * separate account; it is a report, not a bank integration. Our fee is part
 * of what is held until it is drawn.
 */
export async function clientMoneyReport() {
  const trips = await prisma.trip.findMany({
    where: { OR: [{ invoices: { some: { payments: { some: {} } } } }, { moneyOut: { some: {} } }] },
    orderBy: { startDate: "asc" },
    select: { id: true, name: true, status: true, startDate: true, client: { select: { name: true } }, agency: { select: { name: true } } },
  });
  const rows = await Promise.all(trips.map(async (t) => ({ ...t, ...(await tripLedger(t.id)) })));
  const total = (k: "receivedGbp" | "vendorPaidGbp" | "refundedGbp" | "heldGbp") => rows.reduce((a, r) => a.plus(r[k]), ZERO);
  return { rows, totals: { receivedGbp: total("receivedGbp"), vendorPaidGbp: total("vendorPaidGbp"), refundedGbp: total("refundedGbp"), heldGbp: total("heldGbp") } };
}

// ---------------------------------------------------------------------------
// Reads
// ---------------------------------------------------------------------------

const invoiceListSelect = {
  id: true,
  number: true,
  kind: true,
  status: true,
  totalGbp: true,
  issuedAt: true,
  dueAt: true,
  trip: { select: { id: true, name: true } },
  schedule: { orderBy: { dueAt: "asc" as const }, select: { kind: true, amountGbp: true, dueAt: true } },
  payments: { select: { amountGbp: true } },
} satisfies Prisma.InvoiceSelect;

function withMoney<T extends { totalGbp: Prisma.Decimal; payments: { amountGbp: Prisma.Decimal }[] }>(i: T, creditedGbp: Prisma.Decimal) {
  const paidGbp = i.payments.reduce((a, p) => a.plus(p.amountGbp), ZERO);
  return { ...i, paidGbp, creditedGbp, outstandingGbp: outstanding({ totalGbp: i.totalGbp, creditedGbp, paidGbp }) };
}

async function creditsFor(ids: string[]) {
  if (!ids.length) return new Map<string, Prisma.Decimal>();
  const rows = await prisma.invoice.groupBy({ by: ["creditsInvoiceId"], where: { creditsInvoiceId: { in: ids }, status: { not: "VOID" } }, _sum: { totalGbp: true } });
  return new Map(rows.map((r) => [r.creditsInvoiceId!, r._sum.totalGbp ?? ZERO]));
}

/** An agency's invoices and credit notes, newest first. Scoped by agency id, always. */
type InvoiceScope = { agencyId: string } | { clientId: string } | { staff: true };

// A traveller sees only invoices billed to them (a direct trip), never their agency's.
const scopeWhere = (scope: InvoiceScope): Prisma.InvoiceWhereInput =>
  "agencyId" in scope ? { agencyId: scope.agencyId } : "clientId" in scope ? { clientId: scope.clientId, billTo: "CLIENT" } : {};

/** Paged for staff and agencies (ACX.6); a traveller's few invoices come in one go. */
export async function listInvoices(scope: InvoiceScope | { all: true }, paging = { skip: 0, take: 200 }) {
  const rows = await prisma.invoice.findMany({
    where: "all" in scope ? {} : scopeWhere(scope),
    orderBy: [{ issuedAt: "desc" }, { id: "desc" }],
    skip: paging?.skip,
    take: paging?.take,
    select: invoiceListSelect,
  });
  const credits = await creditsFor(rows.map((r) => r.id));
  return rows.map((r) => withMoney(r, credits.get(r.id) ?? ZERO));
}

/** One invoice as printed. Null when it is outside the scope (another agency, or not billed to this traveller). */
export async function loadInvoice(id: string, scope: InvoiceScope) {
  const invoice = await prisma.invoice.findFirst({
    where: { id, ...scopeWhere(scope) },
    select: {
      ...invoiceListSelect,
      billTo: true,
      billToSnapshot: true,
      companySnapshot: true,
      rates: true,
      voidedAt: true,
      credits: { select: { id: true, number: true } },
      lines: {
        orderBy: { position: "asc" },
        select: { position: true, kind: true, description: true, quantity: true, unitCostLocal: true, costCurrency: true, unitAmountGbp: true, amountGbp: true, isPureAgentCost: true },
      },
    },
  });
  if (!invoice) return null;
  const credited = (await creditsFor([invoice.id])).get(invoice.id) ?? ZERO;
  const company = invoice.companySnapshot as { name: string; address: string; email: string; bankDetails: string };
  return {
    ...withMoney(invoice, credited),
    billToSnapshot: invoice.billToSnapshot as { name: string; lines: string[] },
    company,
    howToPay: paymentProvider().instructions({ invoiceNumber: invoice.number, bankDetails: company.bankDetails }),
  };
}

export type InvoiceView = NonNullable<Awaited<ReturnType<typeof loadInvoice>>>;

/** The billing panel on a staff trip page. */
export async function loadStaffTripBilling(tripId: string) {
  const [invoices, ledger, cancellation, deposit, vendors, trip] = await Promise.all([
    prisma.invoice.findMany({ where: { tripId }, orderBy: { issuedAt: "desc" }, select: { ...invoiceListSelect, payments: { orderBy: { receivedAt: "desc" }, select: { id: true, amountGbp: true, method: true, receivedAt: true, providerReference: true } } } }),
    tripLedger(tripId),
    prisma.cancellationQuote.findFirst({ where: { tripId, status: "PROPOSED" }, orderBy: { computedAt: "desc" }, select: { id: true, lines: true, totalGbp: true, computedAt: true } }),
    depositState(tripId),
    prisma.vendor.findMany({
      where: { components: { some: { itineraryItems: { some: { itinerary: { tripId } } } } } },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.trip.findUnique({ where: { id: tripId }, select: { status: true, depositWaivedAt: true } }),
  ]);
  const credits = await creditsFor(invoices.map((i) => i.id));
  return {
    invoices: invoices.map((i) => withMoney(i, credits.get(i.id) ?? ZERO)),
    ledger,
    cancellation: cancellation ? { ...cancellation, lines: cancellation.lines as CancelResult[] } : null,
    deposit,
    vendors,
    status: trip?.status ?? null,
    depositWaivedAt: trip?.depositWaivedAt ?? null,
    hasSettings: (await loadBillingSettings()) !== null,
  };
}
