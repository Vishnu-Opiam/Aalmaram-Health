"use server";

import { requireAgencyUser } from "@/lib/auth/guards";
import { validation } from "@/lib/errors";
import { refreshUrl } from "@/lib/refresh-url";
import { ACTIVITY_ACTIONS, logActivity } from "@/lib/services/activity-log";
import { addBlock, moveBlock, removeBlock } from "@/lib/services/itinerary-blocks";
import { draftAgencyWeek, keepAgencySuggestions } from "@/lib/services/ai-planning";
import {
  addSupplierLine,
  approveProposal,
  createAgencyTraveller,
  createAgencyTrip,
  placeHealthDays,
  removeSupplierLine,
  setAgencyPrice,
  setPackageVariants,
  shareProposal,
  withdrawProposal,
} from "@/lib/services/agency-trips";
import { parseForm, runAction, successState, type FormState } from "@/lib/validation/form";
import {
  agencyPriceSchema,
  agencyTravellerSchema,
  agencyTripSchema,
  blockAddSchema,
  blockMoveSchema,
  blockRemoveSchema,
  healthStartSchema,
  supplierLineSchema,
  variantsSchema,
} from "@/lib/validation/schemas";

/**
 * Agency trip actions (AC4). The agency is always the signed-in user's own;
 * every id from the browser is re-scoped to it in the service layer.
 */

const tripUrl = (id: string, hash = "") => refreshUrl(`/agency/trips/${id}${hash}`);

function auditFields(user: Awaited<ReturnType<typeof requireAgencyUser>>) {
  return { actorUserId: null, actorLabel: `${user.name} (${user.agency.name})` };
}

export async function createTravellerAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("agency.traveller_create", formData, async () => {
    const user = await requireAgencyUser();
    const input = parseForm(agencyTravellerSchema, formData);
    const client = await createAgencyTraveller(input, user);
    return successState("Traveller added.", `/agency/trips/new?traveller=${client.id}`);
  });
}

export async function createTripAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("agency.trip_create", formData, async () => {
    const user = await requireAgencyUser();
    const input = parseForm(agencyTripSchema, formData);
    const trip = await createAgencyTrip(input, user);
    return successState("Trip created. Now place the health days.", `/agency/trips/${trip.id}`);
  });
}

export async function placeHealthDaysAction(tripId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("agency.health_days", formData, async () => {
    const user = await requireAgencyUser();
    const input = parseForm(healthStartSchema, formData);
    await placeHealthDays(tripId, input.healthStart, { kind: "agency", user });
    return successState("Health days placed.", tripUrl(tripId, "#itinerary"));
  });
}

export async function setVariantsAction(tripId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("agency.variants", formData, async () => {
    const user = await requireAgencyUser();
    const parsed = variantsSchema.safeParse({ variants: formData.getAll("variants") });
    if (!parsed.success) throw validation("Choose a package for each traveller.", { variants: [parsed.error.issues[0].message] });
    await setPackageVariants(tripId, parsed.data.variants, { kind: "agency", user });
    return successState("Packages updated.", tripUrl(tripId, "#pricing"));
  });
}

export async function addSupplierLineAction(tripId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("agency.supplier_add", formData, async () => {
    const user = await requireAgencyUser();
    const input = parseForm(supplierLineSchema, formData);
    await addSupplierLine(tripId, input, user);
    return successState("Added as booked by your agency.", tripUrl(tripId, "#suppliers"));
  });
}

export async function removeSupplierLineAction(lineId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("agency.supplier_remove", formData, async () => {
    const user = await requireAgencyUser();
    const line = await removeSupplierLine(lineId, user);
    return successState("Removed.", tripUrl(line.tripId, "#suppliers"));
  });
}

export async function setAgencyPriceAction(tripId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("agency.price", formData, async () => {
    const user = await requireAgencyUser();
    const input = parseForm(agencyPriceSchema, formData);
    await setAgencyPrice(tripId, input, user);
    return successState("Selling price saved.", tripUrl(tripId, "#pricing"));
  });
}

export async function shareProposalAction(tripId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("agency.proposal_share", formData, async () => {
    const user = await requireAgencyUser();
    const { link } = await shareProposal(tripId, { kind: "agency", user });
    // The link is shown once, to the agency, which sends it itself.
    return { ...successState("Proposal ready. Copy the link and send it to your traveller."), data: { link } };
  });
}

export async function withdrawProposalAction(proposalId: string, tripId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("agency.proposal_withdraw", formData, async () => {
    const user = await requireAgencyUser();
    await withdrawProposal(proposalId, { kind: "agency", user });
    return successState("Proposal withdrawn. The link no longer works.", tripUrl(tripId, "#proposal"));
  });
}

export async function approveProposalAction(proposalId: string, tripId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("agency.proposal_approve", formData, async () => {
    const user = await requireAgencyUser();
    await approveProposal(proposalId, { kind: "agency", user });
    return successState("Approved. The plan is locked and the trip is awaiting payment.", tripUrl(tripId));
  });
}

// ------------------------------------------------------------------ builder

export async function agencyAddBlockAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("agency.block_add", formData, async () => {
    const user = await requireAgencyUser();
    const input = parseForm(blockAddSchema, formData);
    const block = await addBlock({ ...input, scope: { kind: "agency", agencyId: user.agency.id }, addedBy: "AGENCY" });
    await logActivity({
      action: ACTIVITY_ACTIONS.BLOCK_ADDED,
      entityType: "Trip",
      entityId: input.tripId,
      ...auditFields(user),
      metadata: { blockId: block.id, componentId: input.componentId, addedBy: "AGENCY" },
    });
    return successState("Added to the plan.", tripUrl(input.tripId, `#day-${input.day}`));
  });
}

export async function agencyMoveBlockAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("agency.block_move", formData, async () => {
    const user = await requireAgencyUser();
    const input = parseForm(blockMoveSchema, formData);
    const { tripId } = await moveBlock({ ...input, scope: { kind: "agency", agencyId: user.agency.id } });
    await logActivity({ action: ACTIVITY_ACTIONS.BLOCK_MOVED, entityType: "Trip", entityId: tripId, ...auditFields(user), metadata: { blockId: input.blockId } });
    return successState("Moved.", tripUrl(tripId, `#day-${input.day}`));
  });
}

export async function agencyRemoveBlockAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("agency.block_remove", formData, async () => {
    const user = await requireAgencyUser();
    const input = parseForm(blockRemoveSchema, formData);
    const { tripId } = await removeBlock({ ...input, scope: { kind: "agency", agencyId: user.agency.id } });
    await logActivity({ action: ACTIVITY_ACTIONS.BLOCK_REMOVED, entityType: "Trip", entityId: tripId, ...auditFields(user), metadata: { blockId: input.blockId } });
    return successState("Removed.", tripUrl(tripId, "#itinerary"));
  });
}

// ------------------------------------------------------------------ AI draft (AC4.4)

export async function draftWeekAction(tripId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("agency.draft_week", formData, async () => {
    const user = await requireAgencyUser();
    const { added } = await draftAgencyWeek(tripId, user.agency.id);
    return successState(
      added > 0 ? `${added} suggestions added. Keep or remove each one.` : "Nothing new fits the free days.",
      tripUrl(tripId, "#itinerary"),
    );
  });
}

export async function keepSuggestionsAction(tripId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("agency.keep_suggestions", formData, async () => {
    const user = await requireAgencyUser();
    const kept = await keepAgencySuggestions(tripId, user.agency.id);
    return successState(`${kept} suggestions kept.`, tripUrl(tripId, "#itinerary"));
  });
}
