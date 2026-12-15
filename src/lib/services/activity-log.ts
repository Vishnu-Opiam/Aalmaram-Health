import "server-only";
import type { Prisma, PrismaClient } from "@prisma/client";
import { prisma } from "@/lib/db";
import { logger } from "@/lib/logger";

/**
 * Lightweight audit trail.
 *
 * Privacy: metadata carries identifiers, counts and status names only. Intake
 * free text, change-request messages and report bodies are never copied here.
 */
export const ACTIVITY_ACTIONS = {
  CLIENT_CREATED: "client.created",
  CLIENT_UPDATED: "client.updated",
  CLIENT_INVITED: "client.invited",
  CLIENT_PASSWORD_SET: "client.password_set",
  FEED_INGESTED: "feed.ingested",
  CLIENT_PORTAL_SIGNED_IN: "client.portal_signed_in",
  WEBSITE_REQUEST_RECEIVED: "client.website_request",
  AGENCY_ENQUIRY_RECEIVED: "agency_enquiry.received",
  AGENCY_ENQUIRY_STATUS_CHANGED: "agency_enquiry.status_changed",
  VENDOR_CREATED: "vendor.created",
  VENDOR_UPDATED: "vendor.updated",
  BRANCH_CREATED: "branch.created",
  BRANCH_UPDATED: "branch.updated",
  PRACTITIONER_CREATED: "practitioner.created",
  PRACTITIONER_UPDATED: "practitioner.updated",
  TRIP_CREATED: "trip.created",
  TRIP_UPDATED: "trip.updated",
  TRIP_REQUIREMENTS_UPDATED: "trip.requirements_updated",
  CONVERSATION_ADDED: "conversation.added",
  BLOCK_ADDED: "itinerary.block_added",
  BLOCK_MOVED: "itinerary.block_moved",
  BLOCK_REMOVED: "itinerary.block_removed",
  ITINERARY_CONFIRMED: "itinerary.confirmed",
  ITINERARY_REOPENED: "itinerary.reopened",
  BOOKING_STATUS_CHANGED: "booking.status_changed",
  AI_REQUIREMENTS_DRAFTED: "ai.requirements_drafted",
  AI_ITINERARY_DRAFTED: "ai.itinerary_drafted",
  AI_SUGGESTIONS_APPROVED: "ai.suggestions_approved",
  CLIENT_ASKED_FOR_PERSON: "client.asked_for_person",
  TRAVELLER_CHANGE_REQUESTED: "trip.change_requested",
  MODULE_CREATED: "module.created",
  MODULE_UPDATED: "module.updated",
  CATALOGUE_CREATED: "catalogue.created",
  CATALOGUE_UPDATED: "catalogue.updated",
  COMPONENT_CREATED: "component.created",
  COMPONENT_UPDATED: "component.updated",
  ITINERARY_CREATED: "itinerary.created",
  ITINERARY_UPDATED: "itinerary.updated",
  ITINERARY_ITEM_ADDED: "itinerary.item_added",
  ITINERARY_ITEM_UPDATED: "itinerary.item_updated",
  ITINERARY_ITEM_REMOVED: "itinerary.item_removed",
  ITINERARY_ITEM_REORDERED: "itinerary.item_reordered",
  ITINERARY_PUBLISHED: "itinerary.published",
  ITINERARY_UNPUBLISHED: "itinerary.unpublished",
  ITINERARY_REPUBLISHED: "itinerary.republished",
  ITINERARY_STATUS_CHANGED: "itinerary.status_changed",
  REPORT_GENERATED: "report.generated",
  REPORT_UPDATED: "report.updated",
  REPORT_PUBLISHED: "report.published",
  CLIENT_APPROVED: "client.approved_itinerary",
  CHANGE_REQUEST_SUBMITTED: "change_request.submitted",
  CHANGE_REQUEST_RESOLVED: "change_request.resolved",
  PACKAGE_UPDATED: "package.updated",
  PACKAGE_PRICE_ADDED: "package.price_added",
  PACKAGE_TEST_UPDATED: "package.test_updated",
  FEE_ADDED: "fee.added",
  FX_RATE_ADDED: "fx.added",
  WEEK_TEMPLATE_SAVED: "week_template.saved",
  VENDOR_LISTING_CHANGED: "vendor.listing_changed",
  AGENCY_CREATED: "agency.created",
  AGENCY_UPDATED: "agency.updated",
  AGENCY_STATUS_CHANGED: "agency.status_changed",
  AGENCY_BRANDING_UPDATED: "agency.branding_updated",
  AGENCY_AGREEMENT_ACCEPTED: "agency.agreement_accepted",
  AGENCY_USER_INVITED: "agency_user.invited",
  AGENCY_USER_ACTIVATED: "agency_user.activated",
  AGENCY_USER_DEACTIVATED: "agency_user.deactivated",
  AGENCY_USER_REACTIVATED: "agency_user.reactivated",
  AGENCY_USER_SIGNED_IN: "agency_user.signed_in",
  AGENCY_CLIENT_CONTACTED_DIRECT: "client.agency_client_contacted_us",
  HEALTH_DAYS_PLACED: "trip.health_days_placed",
  TRIP_STATUS_CHANGED: "trip.status_changed",
  QUOTE_FROZEN: "trip.quote_frozen",
  AGENCY_PRICE_SET: "trip.agency_price_set",
  PROPOSAL_SHARED: "proposal.shared",
  PROPOSAL_VIEWED: "proposal.viewed",
  PROPOSAL_CONFIRMED: "proposal.client_confirmed",
  PROPOSAL_APPROVED: "proposal.approved",
  CASE_MANAGER_ASSIGNED: "trip.case_manager_assigned",
  QUESTIONNAIRE_SET: "trip.questionnaire_set",
  BOOKINGS_CREATED: "booking.created",
  BOOKING_EVENT: "booking.event",
  TASK_CREATED: "task.created",
  TASK_DONE: "task.done",
  INVOICE_ISSUED: "invoice.issued",
  INVOICE_VOIDED: "invoice.voided",
  PAYMENT_RECORDED: "payment.recorded",
  DEPOSIT_GATE_OVERRIDDEN: "trip.deposit_gate_overridden",
  CANCELLATION_QUOTED: "trip.cancellation_quoted",
  CREDIT_NOTE_ISSUED: "invoice.credit_note_issued",
  CANCELLATION_DECIDED: "trip.cancellation_decided",
  MONEY_OUT_RECORDED: "money.out_recorded",
  BILLING_SETTINGS_UPDATED: "billing.settings_updated",
  INCIDENT_LOGGED: "trip.incident_logged",
  INCIDENT_RESOLVED: "trip.incident_resolved",
  FEEDBACK_RECEIVED: "trip.feedback_received",
  TESTIMONIAL_APPROVED: "feedback.testimonial_approved",
  VETTING_RECORDED: "vendor.vetting_recorded",
  STANDARD_PUBLISHED: "standard.published",
  COMPLAINT_OPENED: "complaint.opened",
  COMPLAINT_UPDATED: "complaint.updated",
  SERIOUS_FINDINGS_CHECKLIST: "trip.serious_findings_checklist",
  CLIENT_EXPORTED: "client.exported",
  CLIENT_ERASED: "client.erased",
  RETENTION_APPLIED: "privacy.retention_applied",
  FILE_UPLOADED: "file.uploaded",
  FILE_REMOVED: "file.removed",
  STAFF_SIGNED_IN: "staff.signed_in",
} as const;

export type ActivityAction =
  (typeof ACTIVITY_ACTIONS)[keyof typeof ACTIVITY_ACTIONS];

export type ActivityEntity =
  | "Client"
  | "AgencyEnquiry"
  | "Vendor"
  | "Branch"
  | "Practitioner"
  | "Trip"
  | "Conversation"
  | "FeedPost"
  | "Module"
  | "Catalogue"
  | "Component"
  | "Itinerary"
  | "ItineraryItem"
  | "Report"
  | "ChangeRequest"
  | "HealthCheckPackage"
  | "TripFeedback"
  | "FeeSchedule"
  | "FxRate"
  | "WeekTemplate"
  | "Agency"
  | "AgencyUser"
  | "Proposal"
  | "Booking"
  | "Task"
  | "Invoice"
  | "Payment"
  | "MoneyOut"
  | "BillingSettings"
  | "Incident"
  | "Feedback"
  | "Complaint"
  | "StandardSummary"
  | "StoredFile"
  | "User";

export type LogActivityInput = {
  action: ActivityAction;
  entityType: ActivityEntity;
  entityId: string;
  /** Null when the actor is a client rather than an internal user. */
  actorUserId?: string | null;
  /** Human label shown in the activity feed, e.g. "Priya Menon" or "Client". */
  actorLabel: string;
  metadata?: Prisma.InputJsonValue;
};

type Db = PrismaClient | Prisma.TransactionClient;

/**
 * Writes an audit row. Never allowed to break the operation it is recording -
 * a failed audit write is logged and swallowed.
 */
export async function logActivity(
  input: LogActivityInput,
  db: Db = prisma,
): Promise<void> {
  try {
    await db.activityLog.create({
      data: {
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId,
        actorUserId: input.actorUserId ?? null,
        actorLabel: input.actorLabel,
        metadata: input.metadata ?? undefined,
      },
    });
  } catch (error) {
    logger.error("activity log write failed", error, {
      action: input.action,
      entityType: input.entityType,
    });
  }
}

const ACTION_LABELS: Record<string, string> = {
  "client.created": "Client created",
  "client.exported": "Client's data exported",
  "client.erased": "Client's personal data erased",
  "privacy.retention_applied": "Old records removed (retention)",
  "client.updated": "Client details updated",
  "client.invited": "Portal invitation sent",
  "client.password_set": "Portal login set",
  "client.portal_signed_in": "Client signed in to their portal",
  "client.website_request": "Free conversation requested on the website",
  "feed.ingested": "Instagram posts fetched for the feed",
  "vendor.created": "Vendor created",
  "vendor.updated": "Vendor updated",
  "branch.created": "Branch added",
  "branch.updated": "Branch updated",
  "practitioner.created": "Practitioner added",
  "practitioner.updated": "Practitioner updated",
  "trip.created": "Trip created",
  "trip.updated": "Trip details updated",
  "trip.requirements_updated": "Trip requirements updated",
  "conversation.added": "Conversation recorded",
  "itinerary.block_added": "Activity added to itinerary",
  "itinerary.block_moved": "Activity moved",
  "itinerary.block_removed": "Activity removed",
  "itinerary.confirmed": "Itinerary confirmed and locked",
  "itinerary.reopened": "Itinerary reopened for changes",
  "ai.requirements_drafted": "AI drafted the trip requirements",
  "ai.itinerary_drafted": "AI drafted suggested activities",
  "ai.suggestions_approved": "Staff approved the AI's suggestions",
  "client.asked_for_person": "Client asked to talk to a person",
  "module.created": "Module created",
  "module.updated": "Module updated",
  "catalogue.created": "Catalogue created",
  "catalogue.updated": "Catalogue updated",
  "component.created": "Component created",
  "component.updated": "Component updated",
  "itinerary.created": "Itinerary created",
  "itinerary.updated": "Itinerary updated",
  "itinerary.item_added": "Component added to itinerary",
  "itinerary.item_updated": "Itinerary item updated",
  "itinerary.item_removed": "Itinerary item removed",
  "itinerary.item_reordered": "Itinerary reordered",
  "itinerary.published": "Proposal published to client",
  "itinerary.unpublished": "Proposal withdrawn for editing",
  "itinerary.republished": "Revised proposal published",
  "itinerary.status_changed": "Itinerary status changed",
  "report.generated": "What-to-Expect report generated",
  "report.updated": "What-to-Expect report edited",
  "report.published": "What-to-Expect report published",
  "client.approved_itinerary": "Client approved the itinerary",
  "change_request.submitted": "Client requested changes",
  "change_request.resolved": "Change request resolved",
  "package.updated": "Health check package updated",
  "package.price_added": "Package price added",
  "package.test_updated": "Package test updated",
  "fee.added": "Fee added",
  "fx.added": "Exchange rate added",
  "week_template.saved": "Sample week saved",
  "vendor.listing_changed": "Vendor listing consent changed",
  "agency.created": "Agency created",
  "agency.updated": "Agency updated",
  "agency.status_changed": "Agency status changed",
  "agency.branding_updated": "Agency branding updated",
  "agency.agreement_accepted": "Agency accepted the agreement",
  "agency_user.invited": "Agency user invited",
  "agency_user.activated": "Agency user set their password",
  "agency_user.deactivated": "Agency user deactivated",
  "agency_user.reactivated": "Agency user reactivated",
  "agency_user.signed_in": "Agency user signed in",
  "client.agency_client_contacted_us": "An agency's client contacted us directly",
  "trip.health_days_placed": "Health days placed",
  "trip.status_changed": "Trip status changed",
  "trip.quote_frozen": "Trip price frozen",
  "trip.agency_price_set": "Agency selling price set",
  "proposal.shared": "Proposal link created",
  "proposal.viewed": "Proposal opened by the traveller",
  "proposal.client_confirmed": "Traveller confirmed the proposal",
  "proposal.approved": "Trip approved",
  "trip.case_manager_assigned": "Case manager assigned",
  "trip.questionnaire_set": "Questionnaire status changed",
  "booking.created": "Bookings created",
  "booking.event": "Booking updated",
  "task.created": "Task created",
  "task.done": "Task done",
  "invoice.issued": "Invoice issued",
  "invoice.voided": "Invoice voided",
  "payment.recorded": "Payment recorded",
  "trip.deposit_gate_overridden": "Booking allowed before the deposit",
  "trip.cancellation_quoted": "Cancellation quote made",
  "invoice.credit_note_issued": "Credit note issued",
  "trip.incident_logged": "Incident logged",
  "trip.incident_resolved": "Incident resolved",
  "trip.feedback_received": "Traveller feedback received",
  "feedback.testimonial_approved": "Testimonial approved",
  "vendor.vetting_recorded": "Vetting visit recorded",
  "standard.published": "Standard published",
  "complaint.opened": "Complaint opened",
  "complaint.updated": "Complaint updated",
  "file.uploaded": "File uploaded",
  "file.removed": "File removed",
  "staff.signed_in": "Staff signed in",
};

export function activityLabel(action: string): string {
  return ACTION_LABELS[action] ?? action;
}
