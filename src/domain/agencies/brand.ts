import type { BrandingMode } from "@prisma/client";
import { BRAND } from "@/lib/brand";

/**
 * Whose brand a traveller sees (AC3.6), resolved per trip: a direct trip shows
 * Aal Care; an agency trip shows the agency alone (OWN_BRAND) or "Agency, with
 * Aal Care" (CO_BRANDED). Proposals, the traveller portal and system emails
 * all read this one value.
 */
export type BrandContext = {
  kind: "DIRECT" | "OWN_BRAND" | "CO_BRANDED";
  /** The name in headers and email senders. */
  displayName: string;
  /** "with Aal Care" for co-branded; null otherwise. */
  endorsement: string | null;
  /** An accent safe for text on white, or null to use ours. */
  accent: string | null;
  logoUrl: string | null;
  agencyId: string | null;
};

export type BrandAgency = {
  id: string;
  clientFacingName: string;
  brandingMode: BrandingMode;
  brandColour: string | null;
  logoKey: string | null;
};

export function brandContext(agency: BrandAgency | null, logoUrl: (agencyId: string) => string = (id) => `/agency-logo/${id}`): BrandContext {
  if (!agency) return { kind: "DIRECT", displayName: BRAND, endorsement: null, accent: null, logoUrl: null, agencyId: null };
  const accent = agency.brandColour && contrastOnWhite(agency.brandColour) >= MIN_TEXT_CONTRAST ? agency.brandColour : null;
  return {
    kind: agency.brandingMode,
    displayName: agency.clientFacingName,
    endorsement: agency.brandingMode === "CO_BRANDED" ? `with ${BRAND}` : null,
    accent,
    logoUrl: agency.logoKey ? logoUrl(agency.id) : null,
    agencyId: agency.id,
  };
}

/** WCAG 2 AA for normal text. */
export const MIN_TEXT_CONTRAST = 4.5;

function channel(v: number): number {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const n = Number.parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

/** Contrast ratio of a #RRGGBB colour against white, 1 to 21. */
export function contrastOnWhite(hex: string): number {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return 1;
  return 1.05 / (luminance(hex) + 0.05);
}
