import "server-only";
import fs from "node:fs";
import path from "node:path";
import { env } from "@/lib/env";
import { createHash } from "node:crypto";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/db";

/**
 * Email abstraction.
 *
 * The product only needs a few transactional messages in the MVP. A provider
 * (Resend, SES, Postmark, SMTP) can be dropped in behind `EmailTransport`
 * without touching a single call site.
 *
 * Notifications never block the operation that triggered them: `notify()`
 * catches and logs delivery failures. Confirming an itinerary must not fail
 * because an SMTP host is unreachable.
 */

export type EmailMessage = {
  to: string;
  subject: string;
  /** Plain text. Kept deliberately simple and free of health details. */
  body: string;
};

export interface EmailTransport {
  readonly name: string;
  send(message: EmailMessage): Promise<void>;
}

/** Development transport: writes to stdout and to .mail.log at the repo root. */
class LogTransport implements EmailTransport {
  readonly name = "log";

  async send(message: EmailMessage): Promise<void> {
    const rendered = [
      "──────────── EMAIL (development transport) ────────────",
      `From:    ${env().EMAIL_FROM}`,
      `To:      ${message.to}`,
      `Subject: ${message.subject}`,
      "",
      message.body,
      "───────────────────────────────────────────────────────",
      "",
    ].join("\n");

    console.log(rendered);

    try {
      fs.appendFileSync(
        path.join(process.cwd(), ".mail.log"),
        `${new Date().toISOString()}\n${rendered}\n`,
        "utf8",
      );
    } catch {
      // A read-only filesystem is fine - stdout already has the message.
    }
  }
}

/**
 * Placeholder SMTP transport. Intentionally not wired to a mail library: the
 * MVP ships with EMAIL_TRANSPORT="log". Selecting "smtp" fails loudly at
 * startup rather than silently dropping mail.
 */
class SmtpTransport implements EmailTransport {
  readonly name = "smtp";

  async send(): Promise<void> {
    throw new Error(
      'EMAIL_TRANSPORT="smtp" is selected but no SMTP provider is configured. Implement SmtpTransport in src/lib/services/notifications.ts or set EMAIL_TRANSPORT="log".',
    );
  }
}

let transport: EmailTransport | null = null;

export function getEmailTransport(): EmailTransport {
  if (!transport) {
    transport = env().EMAIL_TRANSPORT === "smtp" ? new SmtpTransport() : new LogTransport();
  }
  return transport;
}

/** Test seam. */
export function setEmailTransport(next: EmailTransport | null) {
  transport = next;
}

/** `template` names the message kind (the sender function), never its content. */
async function notify(template: string, message: EmailMessage): Promise<boolean> {
  const transportName = getEmailTransport().name;
  let sent = false;
  try {
    await getEmailTransport().send(message);
    logger.info("notification sent", { transport: transportName, template });
    sent = true;
  } catch (error) {
    logger.error("notification failed", error, { template });
  }
  await recordNotification(template, transportName, message.to, sent);
  return sent;
}

/** ACX.1: the delivery record. Failing to write it must not fail the send or the action. */
async function recordNotification(template: string, transportName: string, to: string, sent: boolean) {
  try {
    await prisma.notificationLog.create({
      data: { template, transport: transportName, recipientHash: recipientHash(to), status: sent ? "SENT" : "FAILED" },
    });
  } catch (error) {
    logger.error("notification log not written", error, { template });
  }
}

export const recipientHash = (to: string) => createHash("sha256").update(to.trim().toLowerCase()).digest("hex");

// --- notifications ----------------------------------------------------------

/** Internal notifications go to the client's case manager, else the ops inbox. */
export const OPS_INBOX = "operations@aalmaram.example";

/**
 * Tells staff something happened on a trip. Carries ids and names only: what
 * the client wrote or said stays in the dashboard, never in email.
 */
export function sendStaffTripNotice(input: {
  to: string;
  subject: string;
  clientName: string;
  tripName: string;
  what: string;
  adminUrl: string;
}) {
  return notify("staffTripNotice", {
    to: input.to,
    subject: `${input.subject}: ${input.clientName} - ${input.tripName}`,
    body: [input.what, "", `Open the trip: ${input.adminUrl}`].join("\n"),
  });
}

/** A visitor asked for a free conversation. Name and link only; their message stays in the dashboard. */
export function sendStaffWebsiteRequestNotice(input: { name: string; adminUrl: string }) {
  return notify("staffWebsiteRequestNotice", {
    to: OPS_INBOX,
    subject: `Free conversation requested: ${input.name}`,
    body: [`${input.name} asked for a free conversation on the website.`, "", `Open the client: ${input.adminUrl}`].join("\n"),
  });
}


/** An agency asked to become a partner. Agency name and link only; their message stays in the dashboard. */
export function sendStaffAgencyEnquiryNotice(input: { agencyName: string; adminUrl: string }) {
  return notify("staffAgencyEnquiryNotice", {
    to: OPS_INBOX,
    subject: `Partner request: ${input.agencyName}`,
    body: [`${input.agencyName} asked to become a partner on the website.`, "", `Open the request: ${input.adminUrl}`].join("\n"),
  });
}

/** An invitation (or a password reset) for an agency user. The link is single-use and expires. */
export function sendAgencyInvite(input: { to: string; name: string; agencyName: string; link: string; reset: boolean; expiresHours: number }) {
  return notify("agencyInvite", {
    to: input.to,
    subject: input.reset ? "Reset your Aal Care agency password" : `You're invited to Aal Care for ${input.agencyName}`,
    body: [
      `Hello ${input.name},`,
      "",
      input.reset
        ? "Use this link to choose a new password for your Aal Care agency account:"
        : `You have been invited to plan health check trips for ${input.agencyName} on Aal Care. Use this link to choose your password:`,
      input.link,
      "",
      `The link works once and expires in ${input.expiresHours} hours.`,
    ].join("\n"),
  });
}

/**
 * One of an agency's travellers contacted us directly (AC3.9). We tell the
 * agency so the booking stays theirs. Names and a link only.
 */
export function sendAgencyReturnClientNotice(input: { to: string; agencyName: string; clientName: string; link: string }) {
  return notify("agencyReturnClientNotice", {
    to: input.to,
    subject: `${input.clientName} contacted Aal Care directly`,
    body: [
      `${input.clientName}, one of ${input.agencyName}'s travellers, got in touch with us directly.`,
      "We have not quoted or sold them anything: their trip stays with you. Please contact them.",
      "",
      `Open the traveller: ${input.link}`,
    ].join("\n"),
  });
}

/** To the agency (or our ops inbox for a direct traveller) when a traveller confirms a proposal. */
export function sendProposalConfirmedNotice(input: { to: string | null; clientName: string; tripName: string; link: string }) {
  return notify("proposalConfirmedNotice", {
    to: input.to ?? OPS_INBOX,
    subject: `${input.clientName} confirmed the proposal`,
    body: [
      `${input.clientName} confirmed the proposal for "${input.tripName}".`,
      "Please review and approve it. Approval locks the plan and the trip moves to payment.",
      "",
      `Open the trip: ${input.link}`,
    ].join("\n"),
  });
}

/**
 * A booking request a person reviewed and sent to a provider (AC5.3). The
 * text is what staff approved; it never carries health details.
 */
export function sendVendorBookingRequest(input: { to: string; subject: string; body: string }) {
  return notify("vendorBookingRequest", { to: input.to, subject: input.subject, body: input.body });
}

/** Everything is booked (AC5.8): to the agency, or to a direct traveller. */
export function sendTripReadyNotice(input: { to: string; tripName: string; link: string }) {
  return notify("tripReadyNotice", {
    to: input.to,
    subject: `Everything is booked: ${input.tripName}`,
    body: [
      `Every booking for "${input.tripName}" is confirmed.`,
      "Your case manager will be in touch before arrival.",
      "",
      `Open the trip: ${input.link}`,
    ].join("\n"),
  });
}

/** ACX.8: staff checked the AI's suggestions on a direct trip, so the traveller can confirm. */
export function sendSuggestionsApprovedNotice(input: { to: string; tripName: string; link: string }) {
  return notify("suggestionsApprovedNotice", {
    to: input.to,
    subject: `Ready to confirm: ${input.tripName}`,
    body: [
      `We have checked the suggested activities on "${input.tripName}".`,
      "Change anything you like, then confirm when you are happy. Nothing is booked until you do.",
      "",
      `Open the trip: ${input.link}`,
    ].join("\n"),
  });
}

/** A provider declined; we are finding an alternative (AC5.4). Names only. */
export function sendItemReplacingNotice(input: { to: string; tripName: string; itemTitle: string; link: string }) {
  return notify("itemReplacingNotice", {
    to: input.to,
    subject: `Finding an alternative: ${input.itemTitle}`,
    body: [
      `The provider for "${input.itemTitle}" (trip "${input.tripName}") cannot take the booking.`,
      "Your case manager is arranging an alternative and will confirm it with you.",
      "",
      `Open the trip: ${input.link}`,
    ].join("\n"),
  });
}

/** An invoice or credit note is ready in the agency's billing area (AC6.5). Numbers and names only. */
export function sendInvoiceIssuedNotice(input: { to: string; number: string; tripName: string; kind: "INVOICE" | "CREDIT_NOTE"; link: string }) {
  const what = input.kind === "INVOICE" ? "Invoice" : "Credit note";
  return notify("invoiceIssuedNotice", {
    to: input.to,
    subject: `${what} ${input.number}: ${input.tripName}`,
    body: [`${what} ${input.number} for "${input.tripName}" is ready.`, "", `Open it: ${input.link}`].join("\n"),
  });
}

/** The whole trip was cancelled (AC6.6). */
export function sendTripCancelledNotice(input: { to: string; tripName: string; link: string }) {
  return notify("tripCancelledNotice", {
    to: input.to,
    subject: `Cancelled: ${input.tripName}`,
    body: [`"${input.tripName}" has been cancelled. Any refund is shown on the credit note in your billing area.`, "", `Open billing: ${input.link}`].join("\n"),
  });
}

/**
 * An agency's traveller asks for a change (AC7.4). The note goes to the agency
 * only: we do not keep it, and the agency decides and updates the plan.
 */
export function sendTravellerChangeRequest(input: { to: string; travellerName: string; tripName: string; message: string; link: string }) {
  return notify("travellerChangeRequest", {
    to: input.to,
    subject: `Change requested: ${input.travellerName} - ${input.tripName}`,
    body: [`${input.travellerName} asked for a change to "${input.tripName}":`, "", input.message, "", `Open the trip: ${input.link}`].join("\n"),
  });
}

/** AC8.6: an agency's traveller wants to travel again. The agency owns the client; we only pass it on. */
export function sendNextTripRequest(input: { to: string; travellerName: string; tripName: string; link: string }) {
  return notify("nextTripRequest", {
    to: input.to,
    subject: `${input.travellerName} would like to plan another trip`,
    body: [
      `${input.travellerName} asked about another trip, from their trip page for "${input.tripName}".`,
      "We have not replied: they are your client. Please get in touch with them.",
      "",
      `Open the traveller: ${input.link}`,
    ].join("\n"),
  });
}
