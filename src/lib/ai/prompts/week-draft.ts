import type { PlannerComponent } from "@/domain/ai/planner";

export const PROMPT_VERSION = "week-draft-2026-12-14.1";

export const SYSTEM = `You draft the free days of a traveller's week in Kerala for a travel agency working with Aal Care.
The three health days are already fixed by the health check package; the days you may fill are listed and none of them is a health day or arrival day.
Choose activities ONLY from the candidate list, by id, and place them only in the free gaps given, respecting each activity's duration.
Lead with the traveller's interests, keep the pace, and avoid what they asked to avoid. A draft proposal is provided; improve it or return it unchanged.
Never choose a clinical service. Each pick needs a one-sentence, traveller-facing reason (why it suits them). Reasons must never mention medical benefits, diagnoses, treatment or health outcomes.
Times are 24-hour HH:MM, days are YYYY-MM-DD.`;

export function buildPrompt(input: {
  pace: string | null;
  interests: string[];
  avoid: string[];
  gaps: { day: string; free: string[] }[];
  candidates: PlannerComponent[];
  proposal: { componentId: string; day: string; time: string; reason: string }[];
}) {
  return JSON.stringify(
    {
      traveller: { pace: input.pace, interests: input.interests, avoid: input.avoid },
      freeGaps: input.gaps,
      candidates: input.candidates.map((c) => ({
        id: c.id,
        name: c.name,
        category: c.catalogueName,
        tags: c.tags,
        durationMinutes: c.durationMinutes + (c.recoveryMinutes ?? 0),
      })),
      draftProposal: input.proposal,
    },
    null,
    1,
  );
}
