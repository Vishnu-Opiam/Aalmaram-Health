/**
 * Channel protection (AC3.7). An agency's traveller belongs to the agency:
 * we never market to them, and staff see their contact details only while a
 * trip of theirs is upcoming or under way. Framework-free so the rules are
 * unit-tested and shared by forms, services and pages.
 */

export type Ownership = { ownerChannel: "DIRECT" | "AGENCY"; agencyId: string | null };

/** The ownership fields to store for a client, from the agency chosen (or none). */
export function ownershipFor(agencyId: string | null): Ownership {
  return agencyId ? { ownerChannel: "AGENCY", agencyId } : { ownerChannel: "DIRECT", agencyId: null };
}

/** Marketing consent is only ever kept for direct clients. */
export function mayHoldMarketingConsent(ownership: Pick<Ownership, "ownerChannel">): boolean {
  return ownership.ownerChannel === "DIRECT";
}

type TripDates = { startDate: Date; endDate: Date; status?: string };

/**
 * Staff see an agency traveller's email and phone only while one of their
 * trips is upcoming or in progress (not cancelled, not finished). Direct
 * clients' details are always visible to staff.
 */
export function staffMaySeeContact(client: { ownerChannel: string; trips: TripDates[] }, now = new Date()): boolean {
  if (client.ownerChannel !== "AGENCY") return true;
  return client.trips.some((t) => t.status !== "CANCELLED" && t.endDate.getTime() >= startOfDay(now).getTime());
}

function startOfDay(d: Date) {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

/** The masked form shown instead of an agency traveller's contact details. */
export function heldByAgency(agencyName: string | null | undefined): string {
  return agencyName ? `Held by ${agencyName}` : "Held by their agency";
}
