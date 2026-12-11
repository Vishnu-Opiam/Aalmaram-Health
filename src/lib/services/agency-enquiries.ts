import "server-only";
import type { AgencyEnquiryStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { ACTIVITY_ACTIONS, logActivity } from "@/lib/services/activity-log";
import { sendStaffAgencyEnquiryNotice } from "@/lib/services/notifications";
import type { AgencyEnquiryInput } from "@/lib/validation/schemas";

/**
 * A "Become a partner" request from the For travel agencies page. Kept apart
 * from clients: an agency is a business contact, never a traveller lead, and
 * AC3 turns a qualified enquiry into an Agency.
 */
export async function recordAgencyEnquiry(input: AgencyEnquiryInput) {
  const enquiry = await prisma.$transaction(async (tx) => {
    const row = await tx.agencyEnquiry.create({
      data: {
        agencyName: input.agencyName,
        contactName: input.contactName,
        role: input.role,
        email: input.email,
        phone: input.phone,
        website: input.website,
        abtaNumber: input.abtaNumber,
        clientVolume: input.clientVolume,
        message: input.message,
        consentAt: new Date(),
      },
      select: { id: true },
    });
    await logActivity(
      { action: ACTIVITY_ACTIONS.AGENCY_ENQUIRY_RECEIVED, entityType: "AgencyEnquiry", entityId: row.id, actorLabel: "Website" },
      tx,
    );
    return row;
  });

  await sendStaffAgencyEnquiryNotice({ agencyName: input.agencyName, adminUrl: `${env().APP_URL}/admin/agency-enquiries` });
  return enquiry;
}

export async function setAgencyEnquiryStatus(id: string, status: AgencyEnquiryStatus, actor: { id: string; name: string }) {
  const before = await prisma.agencyEnquiry.findUniqueOrThrow({ where: { id }, select: { status: true } });
  if (before.status === status) return;
  await prisma.$transaction(async (tx) => {
    await tx.agencyEnquiry.update({ where: { id }, data: { status } });
    await logActivity(
      {
        action: ACTIVITY_ACTIONS.AGENCY_ENQUIRY_STATUS_CHANGED,
        entityType: "AgencyEnquiry",
        entityId: id,
        actorUserId: actor.id,
        actorLabel: actor.name,
        metadata: { from: before.status, to: status },
      },
      tx,
    );
  });
}
