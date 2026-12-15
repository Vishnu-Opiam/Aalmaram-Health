"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { prisma } from "@/lib/db";
import { requireClient } from "@/lib/auth/guards";
import { verifyPasswordSafely } from "@/lib/auth/password";
import { createClientSession, destroyClientSession } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { AppError, validation } from "@/lib/errors";
import { FEEDBACK_COPY } from "@/content/portal/feedback";
import { addFeedbackPhoto, refreshSiteTestimonials, removeFeedbackPhoto, saveFeedback } from "@/lib/services/feedback";
import { requestNextTrip } from "@/lib/services/after-trip";
import {
  blockAddSchema,
  blockMoveSchema,
  blockPlaceSchema,
  agencyChangeRequestSchema,
  feedbackSchema,
  blockRemoveSchema,
  loginSchema,
  personRequestSchema,
} from "@/lib/validation/schemas";
import { parseForm, runAction, successState, type FormState } from "@/lib/validation/form";
import { ACTIVITY_ACTIONS, logActivity } from "@/lib/services/activity-log";
import {
  addBlock,
  confirmItinerary,
  moveBlock,
  removeBlock,
} from "@/lib/services/itinerary-blocks";
import {
  draftItinerary,
  extractRequirements,
  placeOnDay,
  sendChatMessage,
  suggestionsForSlot,
} from "@/lib/services/ai-planning";
import type { SlotSuggestion } from "@/domain/ai/planner";
import type { ChatMessage } from "@/domain/ai/chat";
import { chatMessageSchema } from "@/lib/validation/schemas";
import { enforceRateLimit } from "@/lib/rate-limit";
import { toUserMessage } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { OPS_INBOX, sendStaffTripNotice } from "@/lib/services/notifications";
import { refreshUrl } from "@/lib/refresh-url";
import { safePortalReturn } from "@/domain/trips/return-to";
import { blockDay, formatTime } from "@/domain/trips/blocks";
import { describePersonRequest, requestAgencyChange, resolvePersonRequest } from "@/lib/services/person-request";

/**
 * Client portal writes. The client comes from the session; every trip and
 * block id from the browser is re-checked against it in the block service,
 * which also keeps the team's health core out of the client's reach.
 */

// `just` marks the block a client just added (or `moved`), so the page can show where it went.
const itineraryUrl = (tripId: string, hash = "", just?: string, moved = false) =>
  `${refreshUrl(`/trip/itinerary?trip=${encodeURIComponent(tripId)}${just ? `&just=${encodeURIComponent(just)}${moved ? "&moved=1" : ""}` : ""}`)}${hash}`;

export async function addClientBlockAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("portal.block.add", formData, async () => {
    const client = await requireClient();
    const { returnTo, ...input } = parseForm(blockAddSchema, formData);
    const block = await addBlock({ ...input, scope: { kind: "client", clientId: client.id }, addedBy: "CLIENT" });
    await logActivity({
      action: ACTIVITY_ACTIONS.BLOCK_ADDED,
      entityType: "Trip",
      entityId: input.tripId,
      actorLabel: client.name,
      metadata: { blockId: block.id, componentId: input.componentId, addedBy: "CLIENT" },
    });
    // From Explore or a place page: back where the client was, with `added=<blockId>` for the toast.
    const back = returnTo ? safePortalReturn(returnTo, { added: block.id }) : null;
    return successState("Added to your trip.", back ? refreshUrl(back) : itineraryUrl(input.tripId, `#day-${input.day}`, block.id));
  });
}

/** An idea dropped on a day (or "Add" pressed): the server picks the time. */
export async function placeClientIdeaAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("portal.block.place", formData, async () => {
    const client = await requireClient();
    const input = parseForm(blockPlaceSchema, formData);
    const block = await placeOnDay(input.tripId, { kind: "client", clientId: client.id }, input.componentId, input.day);
    await logActivity({
      action: ACTIVITY_ACTIONS.BLOCK_ADDED,
      entityType: "Trip",
      entityId: input.tripId,
      actorLabel: client.name,
      metadata: { blockId: block.id, componentId: input.componentId, addedBy: "CLIENT" },
    });
    return successState("Added to your trip.", itineraryUrl(input.tripId, `#day-${input.day}`, block.id));
  });
}

/**
 * Where a block was, as `<componentId>.<day>.<HH:MM>.<branchId|->`, for an Undo
 * link. Read before the change and only returned after the scoped service call
 * has proved the block is the client's.
 */
async function blockWhereabouts(blockId: string): Promise<string | null> {
  const block = await prisma.itineraryItem.findUnique({ where: { id: blockId }, select: { componentId: true, branchId: true, startsAt: true } });
  return block ? [block.componentId, blockDay(block.startsAt), formatTime(block.startsAt), block.branchId ?? "-"].join(".") : null;
}

export async function moveClientBlockAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("portal.block.move", formData, async () => {
    const client = await requireClient();
    const input = parseForm(blockMoveSchema, formData);
    const before = await blockWhereabouts(input.blockId);
    const { tripId } = await moveBlock({ ...input, scope: { kind: "client", clientId: client.id } });
    await logActivity({
      action: ACTIVITY_ACTIONS.BLOCK_MOVED,
      entityType: "Trip",
      entityId: tripId,
      actorLabel: client.name,
      metadata: { blockId: input.blockId },
    });
    // `from` = where it was, so Day by day can offer Undo (a move back).
    const url = itineraryUrl(tripId, `#day-${input.day}`, input.blockId, true);
    return successState("Moved.", before ? url.replace("#", `&from=${encodeURIComponent(before)}#`) : url);
  });
}

export async function removeClientBlockAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("portal.block.remove", formData, async () => {
    const client = await requireClient();
    const input = parseForm(blockRemoveSchema, formData);
    const before = await blockWhereabouts(input.blockId);
    const { tripId } = await removeBlock({ ...input, scope: { kind: "client", clientId: client.id } });
    await logActivity({
      action: ACTIVITY_ACTIONS.BLOCK_REMOVED,
      entityType: "Trip",
      entityId: tripId,
      actorLabel: client.name,
      metadata: { blockId: input.blockId },
    });
    // Back to the same day, so the client sees what changed.
    // `day` keeps that day in view; `removed` = what it was, so the page can offer Undo (adding it back).
    const day = String(formData.get("day") ?? "");
    const isDay = /^\d{4}-\d{2}-\d{2}$/.test(day);
    const marks = `${isDay ? `&day=${day}` : ""}${before ? `&removed=${encodeURIComponent(before)}` : ""}`;
    return successState(
      "Removed.",
      `${refreshUrl(`/trip/itinerary?trip=${encodeURIComponent(tripId)}${marks}`)}${isDay ? `#day-${day}` : ""}`,
    );
  });
}

/** The client's explicit "Confirm my itinerary": locks it ahead of payment and booking. */
export async function confirmItineraryAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("portal.itinerary.confirm", formData, async () => {
    const client = await requireClient();
    const tripId = String(formData.get("tripId") ?? "");
    const { trip, blocks } = await confirmItinerary(tripId, { kind: "client", clientId: client.id });

    await logActivity({
      action: ACTIVITY_ACTIONS.ITINERARY_CONFIRMED,
      entityType: "Trip",
      entityId: trip.id,
      actorLabel: client.name,
      metadata: { blocks },
    });
    const manager = await prisma.client.findUnique({
      where: { id: client.id },
      select: { relationshipManager: { select: { email: true } } },
    });
    await sendStaffTripNotice({
      to: manager?.relationshipManager?.email ?? OPS_INBOX,
      subject: "Itinerary confirmed",
      clientName: client.name,
      tripName: trip.name,
      what: `${client.name} confirmed their itinerary (${blocks} activities). Next: collect payment, then book.`,
      adminUrl: `${env().APP_URL.replace(/\/$/, "")}/admin/trips/${trip.id}`,
    });
    // Home shows what happens next (payment, then booking).
    return successState("Thank you — your itinerary is confirmed.", refreshUrl(`/trip?trip=${encodeURIComponent(trip.id)}`));
  });
}

// ---------------------------------------------------------------------------
// AI: suggestions, chat, "Suggest things for my free days", "Ask … to get in touch"
// ---------------------------------------------------------------------------

/** Ideas for a "+" in the client's builder. */
export async function suggestForClientSlot(tripId: string, day: string, time: string) {
  const client = await requireClient();
  return suggestionsForSlot(tripId, { kind: "client", clientId: client.id }, day, time);
}

export type ChatState = {
  messages: ChatMessage[];
  readyToBuild: boolean;
  suggestions: SlotSuggestion[];
  error: string | null;
};

export async function sendChatMessageAction(prev: ChatState, formData: FormData): Promise<ChatState> {
  try {
    const client = await requireClient();
    const input = chatMessageSchema.safeParse({ tripId: formData.get("tripId"), text: formData.get("text") });
    if (!input.success) return { ...prev, error: input.error.issues[0]?.message ?? "Please write a message." };
    await enforceRateLimit(`chat:${client.id}`, 30, 10 * 60_000);
    const result = await sendChatMessage(input.data.tripId, client.id, input.data.text);
    return { ...result, error: null };
  } catch (error) {
    logger.warn("portal chat failed", { code: (error as { code?: string })?.code });
    return { ...prev, error: toUserMessage(error) };
  }
}

async function notifyManager(clientId: string, trip: { id: string; name: string }, subject: string, what: string) {
  const record = await prisma.client.findUnique({
    where: { id: clientId },
    select: { name: true, relationshipManager: { select: { email: true } } },
  });
  await sendStaffTripNotice({
    to: record?.relationshipManager?.email ?? OPS_INBOX,
    subject,
    clientName: record?.name ?? "A client",
    tripName: trip.name,
    what,
    adminUrl: `${env().APP_URL.replace(/\/$/, "")}/admin/trips/${trip.id}`,
  });
}

/**
 * Chat → requirements (unless the team has already written them) → AI
 * blocks around the health core. The result is a draft the client edits and
 * must still confirm; the case manager is told so they can review it.
 */
export async function buildMyItineraryAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("portal.ai.build", formData, async () => {
    const client = await requireClient();
    const tripId = String(formData.get("tripId") ?? "");
    const scope = { kind: "client" as const, clientId: client.id };
    await enforceRateLimit(`build:${client.id}`, 5, 10 * 60_000);
    const hasConversation = await prisma.conversation.count({ where: { tripId, clientId: client.id } });
    if (hasConversation) await extractRequirements(tripId, { scope }, { overwrite: false });
    const { added, trip } = await draftItinerary(tripId, { scope });
    await logActivity({
      action: ACTIVITY_ACTIONS.AI_ITINERARY_DRAFTED,
      entityType: "Trip",
      entityId: trip.id,
      actorLabel: client.name,
      metadata: { added, by: "client" },
    });
    await notifyManager(client.id, trip, "AI draft ready", `${client.name} asked the assistant for an itinerary: ${added} suggested activities were added around the health core. Approve them on the trip page so they can confirm.`);
    return successState(`${added} suggestions added to your itinerary.`, itineraryUrl(trip.id));
  });
}

/**
 * "Ask <coordinator> to get in touch", optionally about one experience, place,
 * activity or day (ids only; logged as ids, never free text). With `returnTo`
 * the client stays where they asked, with `asked=1` for the toast.
 */
export async function talkToPersonAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("portal.ai.person", formData, async () => {
    const client = await requireClient();
    const { returnTo, ...input } = parseForm(personRequestSchema, formData);
    const { trip, context } = await resolvePersonRequest(client.id, input);
    await logActivity({
      action: ACTIVITY_ACTIONS.CLIENT_ASKED_FOR_PERSON,
      entityType: "Trip",
      entityId: trip.id,
      actorLabel: client.name,
      metadata: {
        componentId: context.componentId,
        vendorId: context.vendorId,
        blockId: context.blockId,
        day: context.dayKey,
        dayNumber: context.dayNumber,
      },
    });
    const about = describePersonRequest(context);
    await notifyManager(
      client.id,
      trip,
      "Client asked for a person",
      `${client.name} would like to talk to a person${about ? ` about: ${about}` : ""}. Please get in touch.`,
    );
    const back = returnTo ? safePortalReturn(returnTo, { asked: "1" }) : null;
    return successState(
      "We've let your case manager know — they will be in touch shortly.",
      refreshUrl(back ?? `/trip/chat?trip=${encodeURIComponent(trip.id)}&asked=1`),
    );
  });
}

/** Email + the password staff set for the client. Mirrors the admin login. */
export async function clientSignInAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("portal.sign_in", formData, async () => {
    const input = parseForm(loginSchema, formData);
    const h = await headers();
    const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
    await enforceRateLimit(`${ip}:portal-login`, 10, 5 * 60_000);
    await enforceRateLimit(`client-account:${input.email}`, 5, 5 * 60_000);

    const client = await prisma.client.findUnique({
      where: { email: input.email },
      select: { id: true, status: true, passwordHash: true },
    });
    const passwordOk = await verifyPasswordSafely(input.password, client?.passwordHash);
    // One message for every failure, so the form cannot tell which emails have accounts.
    if (!client || !passwordOk || client.status === "ARCHIVED") {
      logger.warn("failed portal login attempt");
      throw new AppError("UNAUTHENTICATED", "That email and password combination is not recognised.");
    }

    await createClientSession(client.id);
    await prisma.client.update({ where: { id: client.id }, data: { lastPortalLoginAt: new Date() } });
    await logActivity({
      action: ACTIVITY_ACTIONS.CLIENT_PORTAL_SIGNED_IN,
      entityType: "Client",
      entityId: client.id,
      actorUserId: null,
      actorLabel: "Client",
    });
    return { status: "success", message: null, fieldErrors: {}, redirectTo: "/trip" } satisfies FormState;
  });
}

export async function signOutClientAction() {
  await destroyClientSession();
  redirect("/trip/sign-in?error=signed_out");
}

/** An agency's traveller asks their agency for a change (AC7.4). */
export async function requestAgencyChangeAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("portal.change_request", formData, async () => {
    const client = await requireClient();
    await enforceRateLimit(`change:${client.id}`, 5, 60 * 60_000);
    const { returnTo, ...input } = parseForm(agencyChangeRequestSchema, formData);
    const trip = await requestAgencyChange(client, input.tripId, input.message);
    const back = returnTo ? safePortalReturn(returnTo, { asked: "agency" }) : null;
    return successState("Sent to your travel agency.", refreshUrl(back ?? `/trip/itinerary?trip=${encodeURIComponent(trip.id)}&asked=agency`));
  });
}

// --- AC8: feedback and another trip --------------------------------------------

const feedbackUrl = (tripId: string, marker = "") => refreshUrl(`/trip/feedback?trip=${encodeURIComponent(tripId)}${marker}`);

export async function saveFeedbackAction(tripId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("trip.feedback", formData, async () => {
    const client = await requireClient();
    const input = parseForm(feedbackSchema, formData);
    await saveFeedback(client, tripId, {
      score: input.score,
      comment: input.comment,
      gpResponse: input.gpResponse,
      consents: { quote: input.quoteConsent, photos: input.photoConsent, gp: input.gpConsent },
    });
    // A changed or withdrawn consent must reach the website at once.
    refreshSiteTestimonials();
    return successState(FEEDBACK_COPY.saved, feedbackUrl(tripId, "&saved=1"));
  });
}

export async function addFeedbackPhotoAction(tripId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("trip.feedback.photo", formData, async () => {
    const client = await requireClient();
    const file = formData.get("photo");
    if (!(file instanceof File) || file.size === 0) throw validation("Choose a photo.", { photo: ["Choose a photo."] });
    await addFeedbackPhoto(client, tripId, file);
    return successState("Photo added.", feedbackUrl(tripId));
  });
}

export async function removeFeedbackPhotoAction(tripId: string, fileId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("trip.feedback.photo_remove", formData, async () => {
    const client = await requireClient();
    await removeFeedbackPhoto(client, tripId, fileId);
    refreshSiteTestimonials();
    return successState("Photo removed.", feedbackUrl(tripId));
  });
}

export async function requestNextTripAction(tripId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("trip.next_trip", formData, async () => {
    const client = await requireClient();
    await requestNextTrip(client, tripId);
    return successState(FEEDBACK_COPY.nextTripSent, feedbackUrl(tripId, "&next=1"));
  });
}
