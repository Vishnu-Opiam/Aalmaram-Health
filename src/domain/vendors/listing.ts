/**
 * Who may see a vendor's real name (pivot rule 7, Part B §7).
 *
 * Outside admin, a vendor is named only once it has agreed to be listed
 * (`listingConsentAt`). Heritage and culture places are public places
 * (museums, forts, palaces), so naming them needs no consent; everything else,
 * health, wellness, stays and transfers, waits for consent and shows a generic
 * label ("Ayurveda centre, Kochi") instead. MediVision is seeded with consent.
 *
 * Masked vendors also lose anything that names them by another route: their
 * slug (the URL), description, highlights and website.
 */

export const OPEN_LISTING_MODULES = new Set(["Heritage & Culture"]);

export type ListableVendor = {
  id: string;
  name: string;
  slug: string;
  listingConsentAt: Date | null;
  publicName: string | null;
  placeType: string | null;
  hqCity: string | null;
  module: { name: string } | null;
};

export function mayNameVendor(v: Pick<ListableVendor, "listingConsentAt" | "module">): boolean {
  return v.listingConsentAt !== null || (v.module !== null && OPEN_LISTING_MODULES.has(v.module.name));
}

/** The generic label a masked vendor goes by. */
export function genericVendorLabel(v: Pick<ListableVendor, "publicName" | "placeType" | "hqCity">): string {
  if (v.publicName?.trim()) return v.publicName.trim();
  const kind = v.placeType?.trim() || "Vetted partner";
  return v.hqCity ? `${kind}, ${v.hqCity}` : kind;
}

export function vendorDisplayName(v: ListableVendor): string {
  return mayNameVendor(v) ? v.name : genericVendorLabel(v);
}

const MASKED_SLUG_PREFIX = "p-";

/** The URL segment for a place: its slug when nameable, else an opaque id-based one. */
export function vendorPublicSlug(v: Pick<ListableVendor, "id" | "slug" | "listingConsentAt" | "module">): string {
  return mayNameVendor(v) ? v.slug : `${MASKED_SLUG_PREFIX}${v.id}`;
}

/** Reverses `vendorPublicSlug` into a lookup. */
export function placeLookup(publicSlug: string): { id: string } | { slug: string } {
  return publicSlug.startsWith(MASKED_SLUG_PREFIX) ? { id: publicSlug.slice(MASKED_SLUG_PREFIX.length) } : { slug: publicSlug };
}
