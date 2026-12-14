"use server";

import { requireUser } from "@/lib/auth/guards";
import { refreshUrl } from "@/lib/refresh-url";
import {
  decideCancellation,
  issueInvoice,
  quoteCancellation,
  recordMoneyOut,
  recordPayment,
  setDepositWaived,
  updateBillingSettings,
  voidInvoice,
} from "@/lib/services/billing";
import { parseDateInput } from "@/domain/shared/dates";
import { parseForm, runAction, successState, type FormState } from "@/lib/validation/form";
import { billingSettingsSchema, moneyOutSchema, paymentSchema } from "@/lib/validation/schemas";

/**
 * Billing actions (AC6), staff only. Ids are bound on the server page; the
 * service re-loads and checks every one.
 */

const billingUrl = (tripId: string) => refreshUrl(`/admin/trips/${tripId}#billing`);

export async function issueInvoiceAction(tripId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("invoice.issue", formData, async () => {
    const user = await requireUser();
    const invoice = await issueInvoice(tripId, user);
    return successState(`Invoice ${invoice.number} issued.`, billingUrl(tripId));
  });
}

export async function voidInvoiceAction(invoiceId: string, tripId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("invoice.void", formData, async () => {
    const user = await requireUser();
    await voidInvoice(invoiceId, user);
    return successState("Invoice voided.", billingUrl(tripId));
  });
}

export async function recordPaymentAction(invoiceId: string, tripId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("payment.record", formData, async () => {
    const user = await requireUser();
    const input = parseForm(paymentSchema, formData);
    const { bookingStarted } = await recordPayment(
      invoiceId,
      { amountGbp: input.amountGbp, method: input.method, receivedAt: parseDateInput(input.receivedOn), provider: "manual", providerReference: input.reference },
      user,
    );
    return successState(bookingStarted ? "Payment recorded. The deposit is in, so booking has started." : "Payment recorded.", billingUrl(tripId));
  });
}

export async function setDepositWaivedAction(tripId: string, waived: boolean, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("trip.deposit_waive", formData, async () => {
    const user = await requireUser();
    await setDepositWaived(tripId, waived, user);
    return successState(waived ? "Booking may start before the deposit." : "Booking waits for the deposit again.", billingUrl(tripId));
  });
}

export async function quoteCancellationAction(tripId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("trip.cancel_quote", formData, async () => {
    const user = await requireUser();
    await quoteCancellation(tripId, user);
    return successState("Cancellation worked out. Check it, then approve or discard.", billingUrl(tripId));
  });
}

export async function decideCancellationAction(quoteId: string, tripId: string, approve: boolean, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("trip.cancel_decide", formData, async () => {
    const user = await requireUser();
    const { creditNote } = await decideCancellation(quoteId, approve, user);
    const message = !approve ? "Cancellation discarded." : creditNote ? `Trip cancelled. Credit note ${creditNote.number} issued.` : "Trip cancelled. Nothing was refundable.";
    return successState(message, billingUrl(tripId));
  });
}

export async function recordMoneyOutAction(tripId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("money.out", formData, async () => {
    const user = await requireUser();
    const input = parseForm(moneyOutSchema, formData);
    await recordMoneyOut(tripId, { ...input, paidAt: parseDateInput(input.paidOn) }, user);
    return successState(input.kind === "REFUND" ? "Refund recorded." : "Vendor payment recorded.", billingUrl(tripId));
  });
}

export async function updateBillingSettingsAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("billing.settings", formData, async () => {
    const user = await requireUser();
    const input = parseForm(billingSettingsSchema, formData);
    await updateBillingSettings(input, user);
    return successState("Billing settings saved.", refreshUrl("/admin/billing"));
  });
}
