/**
 * Every factual, health or commercial claim the site, the agency portal or a
 * proposal may make, with its approval state (Website Positioning Brief §3
 * "Approved health claims" and §9 "Content waiting on decisions").
 *
 * - approved: `text` may be shown.
 * - holding:  the final wording is waiting; `holdingText` is shown instead.
 * - hidden:   nothing is shown until someone approves it.
 *
 * Approving a claim is a one-line change here; pages read claims only through
 * `claim()`, never by copying the text.
 */
export type ClaimStatus = "approved" | "holding" | "hidden";

export type Claim = {
  status: ClaimStatus;
  /** The wording we want once it is approved. */
  text: string;
  /** Shown while `status` is "holding". */
  holdingText?: string;
  /** Who or what the claim waits on (required unless approved). */
  waitingOn?: string;
  /** Where a figure or fact comes from. */
  source?: string;
};

export const CLAIMS = {
  // Approved health claims (Brief §3).
  resultsGpCanUse: {
    status: "approved",
    text: "Results from an NABL-accredited lab, explained by a MediVision doctor, with a clear summary your GP can use.",
  },
  nablStandard: {
    status: "approved",
    text: "NABL accredits medical laboratories to ISO 15189, the same international standard NHS hospital laboratories are accredited to.",
    source: "nabl-india.org; ukas.com; NHS trust accreditation pages",
  },
  gpReadyFormat: {
    status: "hidden",
    text: "MediVision gives you your results in a format your GP can use: in English, in the units UK doctors use, with a one-page summary letter for your GP and copies of any scans.",
    waitingOn: "MediVision to confirm UK units, the GP letter and scan copies (Bibu)",
  },

  // Trust strip (Brief §4).
  trustStripLab: {
    status: "approved",
    text: "NABL-accredited lab: the same international standard (ISO 15189) NHS hospital laboratories are accredited to.",
  },
  trustStripPartner: { status: "approved", text: "MediVision, Kochi" },
  // Turns on by itself once every bookable provider has a current vetting record
  // (AC9.2, see `vettingClaim`); setting "approved" shows it regardless.
  trustStripVetting: {
    status: "hidden",
    text: "Licensed providers, checked in person",
    waitingOn: "Vetting records for every bookable provider, or a human approving the claim",
  },

  // Who does what (Brief §3 "Always make clear").
  whoDoesWhat: { status: "approved", text: "We arrange. MediVision's doctors decide." },
  resultsDirect: { status: "approved", text: "MediVision gives you your results directly." },
  noMedicalAdvice: { status: "approved", text: "Aal Care gives no medical advice, diagnosis or treatment." },

  // Agencies (Part B §8 to §9).
  neverMarketToClients: { status: "approved", text: "We never market to your clients." },
  sellDirectToo: {
    status: "approved",
    text: "Yes, we also work with travellers directly. Clients you bring are yours, and we never market to them.",
  },
  whoCarriesRisk: {
    status: "holding",
    text: "",
    holdingText: "We'll walk you through responsibilities, insurance and terms on our first call.",
    waitingOn: "Lawyer conversation",
  },
  tradeTerms: {
    status: "holding",
    text: "",
    holdingText: "Shared on our first call.",
    waitingOn: "Direct fee vs trade fee decision",
  },

  // Health check details.
  seriousFindings: {
    status: "holding",
    text: "",
    holdingText:
      "If anything needs a closer look, the MediVision doctor explains it in your results consultation and gives you a written referral for your GP.",
    waitingOn: "Written serious-findings protocol (Bibu)",
  },
  yearRoundAvailability: {
    status: "hidden",
    text: "",
    waitingOn: "MediVision to confirm the health check runs all year",
  },
  medivisionFacts: {
    status: "hidden",
    text: "Over 30 years in Kerala diagnostics, with long-standing relationships across the region's hospitals and specialists.",
    waitingOn: "Founding year, branch count, NABL certificate and scope (Bibu)",
  },

  // Prices (Brief §3 "Pricing").
  priceLabel: {
    status: "approved",
    text: "Health check price. Accommodation, transfers and trip planning are quoted separately.",
  },
  ukComparisonTotal: {
    status: "approved",
    text: "£2,560",
    source: "Published UK self-pay prices for the same tests, bought one by one (package document, Sources)",
  },
  healthCheckPrice: {
    status: "hidden",
    text: "",
    waitingOn: "MediVision's international price",
  },

  // Homepage: Kerala facts (docs/website/landing/02). Hidden until each has a source.
  riversWest: {
    status: "hidden",
    text: "Most of Kerala's 44 rivers run west from these hills to the sea, through spice forests where pepper grew long before it reached Europe.",
    waitingOn: "A source for the river count and the pepper history",
  },
  kuttanadBelowSea: {
    status: "hidden",
    text: "In Kuttanad, people farm below sea level, behind walls of earth, and travel by water.",
    waitingOn: "A source for Kuttanad's below-sea-level farming",
  },
  tradingCoast: {
    status: "hidden",
    text: "Kerala has welcomed travellers for two thousand years. Romans came for pepper from the port of Muziris; Arab, Chinese, Portuguese and Dutch traders followed.",
    waitingOn: "A source for the trading history (Muziris, the trading eras)",
  },
  healthyResultsLimit: {
    status: "hidden",
    text: "Healthy results mean the main risks are low. No health check can rule out every condition.",
    waitingOn: "MediVision to approve the wording",
  },

  // Practicalities.
  visa: {
    status: "holding",
    text: "",
    holdingText: "Most visitors need a visa. We'll confirm the right type for your trip on our first call.",
    waitingOn: "Immigration adviser",
  },
} satisfies Record<string, Claim>;

export type ClaimId = keyof typeof CLAIMS;

/** The words to show for a claim, or null when nothing may be shown yet. */
export function claim(id: ClaimId): string | null {
  const c: Claim = CLAIMS[id];
  if (c.status === "approved") return c.text;
  if (c.status === "holding") return c.holdingText ?? null;
  return null;
}

/**
 * The trust strip's vetting line (AC9.2): shown once every bookable provider is
 * checked in person, or when a human has approved the claim above.
 */
export function vettingClaim(allProvidersChecked: boolean): string | null {
  const c: Claim = CLAIMS.trustStripVetting;
  return c.status === "approved" || allProvidersChecked ? c.text : null;
}
