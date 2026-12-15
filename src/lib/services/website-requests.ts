import "server-only";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { ACTIVITY_ACTIONS, logActivity } from "@/lib/services/activity-log";
import { sendAgencyReturnClientNotice, sendStaffWebsiteRequestNotice } from "@/lib/services/notifications";
import type { TalkRequestInput } from "@/lib/validation/schemas";

/**
 * A free-conversation request from the public site becomes a LEAD client plus
 * a WEBSITE conversation, so it lands in the admin the team already uses.
 *
 * The visitor is not signed in, so an existing client's record is never
 * changed from here: their request is only attached as a new conversation.
 *
 * If the email belongs to an agency's traveller (AC3.9), the request stays
 * linked to that agency: staff are told it is an agency traveller, the agency
 * is notified, and nothing is sold to them directly. New website leads are
 * always direct clients.
 */
export async function recordWebsiteRequest(input: TalkRequestInput) {
  const interests = (["health", "wellness", "culture"] as const).filter((key) => input[key]);
  const transcript = [
    `Country: ${input.country}`,
    input.phone ? `Phone: ${input.phone}` : null,
    `Best time to call: ${input.callTime}`,
    `Interested in: ${interests.length ? interests.join(", ") : "not sure yet"}`,
    input.message ? `\n${input.message}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.client.findUnique({
      where: { email: input.email },
      select: { id: true, name: true, agency: { select: { id: true, name: true, replyToEmail: true, users: { where: { role: "OWNER", status: "ACTIVE" }, select: { email: true }, take: 1 } } } },
    });
    const client =
      existing ??
      (await tx.client.create({
        data: { name: input.name, email: input.email, phone: input.phone, country: input.country, status: "LEAD", ownerChannel: "DIRECT" },
        select: { id: true, name: true, agency: { select: { id: true, name: true, replyToEmail: true, users: { select: { email: true } } } } },
      }));
    const conversation = await tx.conversation.create({
      data: { clientId: client.id, channel: "WEBSITE", occurredAt: new Date(), transcript },
      select: { id: true },
    });
    await logActivity(
      {
        action: client.agency ? ACTIVITY_ACTIONS.AGENCY_CLIENT_CONTACTED_DIRECT : ACTIVITY_ACTIONS.WEBSITE_REQUEST_RECEIVED,
        entityType: "Client",
        entityId: client.id,
        actorLabel: "Website",
        metadata: { conversationId: conversation.id, newClient: !existing, ...(client.agency ? { agencyId: client.agency.id } : {}) },
      },
      tx,
    );
    return { clientId: client.id, clientName: client.name, newClient: !existing, agency: client.agency };
  });
  const { agency, clientName, ...outcome } = result;

  const appUrl = env().APP_URL;
  await sendStaffWebsiteRequestNotice({
    name: agency ? `${input.name} (a traveller of ${agency.name}: do not sell directly)` : input.name,
    adminUrl: `${appUrl}/admin/clients/${result.clientId}`,
  });
  const agencyInbox = agency?.replyToEmail ?? agency?.users[0]?.email;
  if (agency && agencyInbox) {
    await sendAgencyReturnClientNotice({
      to: agencyInbox,
      agencyName: agency.name,
      clientName,
      link: `${appUrl}/agency/travellers/${result.clientId}`,
    });
  }

  return outcome;
}
