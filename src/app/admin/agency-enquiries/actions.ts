"use server";

import { AgencyEnquiryStatus } from "@prisma/client";
import { z } from "zod";
import { requireUser } from "@/lib/auth/guards";
import { notFound } from "@/lib/errors";
import { prisma } from "@/lib/db";
import { refreshUrl } from "@/lib/refresh-url";
import { setAgencyEnquiryStatus } from "@/lib/services/agency-enquiries";
import { parseForm, runAction, successState, type FormState } from "@/lib/validation/form";

const statusSchema = z.object({ enquiryId: z.string().min(1), status: z.enum(AgencyEnquiryStatus) });

export async function setAgencyEnquiryStatusAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("agency_enquiry.status", formData, async () => {
    const user = await requireUser();
    const input = parseForm(statusSchema, formData);
    const exists = await prisma.agencyEnquiry.findUnique({ where: { id: input.enquiryId }, select: { id: true } });
    if (!exists) throw notFound("That request");
    await setAgencyEnquiryStatus(input.enquiryId, input.status, { id: user.id, name: user.name });
    return successState("Status updated.", refreshUrl("/admin/agency-enquiries"));
  });
}
