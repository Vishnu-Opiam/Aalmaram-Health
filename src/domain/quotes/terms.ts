import { PROPOSAL_TERMS_VERSION } from "./proposal";

/**
 * The terms a traveller accepts when confirming a proposal. Holding text until
 * the lawyer's version arrives (see PROGRESS.md blockers); bump
 * PROPOSAL_TERMS_VERSION whenever it changes, since the confirmed version is
 * stored with each proposal.
 */
export const PROPOSAL_TERMS = {
  version: PROPOSAL_TERMS_VERSION,
  points: [
    "Confirming tells your travel agency you are happy with this plan. Nothing is booked or charged until the agency approves it and payment is arranged.",
    "The health check is carried out by the partner clinic. It is a screening, not a diagnosis or treatment, and its results are given to you directly by the clinic's doctors.",
    "Times are planned and may move slightly once appointments are booked. You will be told of any change.",
    "Do not share this link: anyone who has it can see and confirm this plan.",
  ],
};
