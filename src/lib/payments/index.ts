import "server-only";
import { randomBytes } from "node:crypto";
import { env } from "@/lib/env";

/**
 * The payment seam (AC6.4). A provider tells the payer how to pay and, for a
 * card provider, starts a payment it confirms later. Every confirmation lands
 * in `recordPayment` (billing service), which is idempotent on
 * (provider, providerReference), so a provider retrying its webhook never
 * counts a payment twice.
 *
 * - manual: bank transfer to the account in Billing settings; staff record it.
 * - fake: tests only; `begin` returns a reference the test then confirms.
 *
 * A real card provider is a third driver behind PAYMENT_PROVIDER, chosen and
 * provisioned by a person (PROGRESS.md blockers).
 */
export type PaymentProviderName = "manual" | "fake";

export type PaymentProvider = {
  name: PaymentProviderName;
  /** What the payer reads under each instalment. */
  instructions(input: { invoiceNumber: string; bankDetails: string }): string;
  /** Starts a payment the provider will confirm; null when a person records it instead. */
  begin(input: { invoiceNumber: string; amountGbp: string }): Promise<{ providerReference: string } | null>;
};

const manual: PaymentProvider = {
  name: "manual",
  instructions: ({ invoiceNumber, bankDetails }) => `Pay by bank transfer, quoting ${invoiceNumber} as the reference.\n${bankDetails}`,
  begin: async () => null,
};

const fake: PaymentProvider = {
  name: "fake",
  instructions: ({ invoiceNumber }) => `Test payments only (${invoiceNumber}).`,
  begin: async () => ({ providerReference: `fake_${randomBytes(8).toString("hex")}` }),
};

export function paymentProvider(name: PaymentProviderName = env().PAYMENT_PROVIDER): PaymentProvider {
  return name === "fake" ? fake : manual;
}
