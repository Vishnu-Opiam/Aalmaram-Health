"use server";

import { headers } from "next/headers";
import { enforceRateLimit } from "@/lib/rate-limit";
import { refreshUrl } from "@/lib/refresh-url";
import { confirmProposal } from "@/lib/services/agency-trips";
import { parseForm, runAction, successState, type FormState } from "@/lib/validation/form";
import { proposalConfirmSchema } from "@/lib/validation/schemas";

export async function confirmProposalAction(token: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("proposal.confirm", formData, async () => {
    const h = await headers();
    const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
    await enforceRateLimit(`${ip}:proposal-confirm`, 10, 10 * 60_000);
    parseForm(proposalConfirmSchema, formData);
    await confirmProposal(token);
    return successState("Thank you. Your plan is confirmed.", refreshUrl(`/proposal/${token}`));
  });
}
