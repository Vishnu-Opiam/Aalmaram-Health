/**
 * Standards and vetting (AC9), all FICTIONAL and suffixed "(demo)":
 * - Every demo vendor but one has a current in-person check. Periyar Wellness
 *   House is left unchecked, so its items cannot be added to a new trip and the
 *   trust strip keeps its vetting line hidden: the gate is visible in the demo.
 * - Two SOP summaries. Published only in local development: on a shared
 *   database (--content-only) they stay drafts, so demo wording never reaches a
 *   public page.
 * - Complaints: one answered on George's finished agency trip (the agency sees
 *   it), one open on Hannah's current trip.
 */
import type { PrismaClient } from "@prisma/client";
import { addDays, keralaDay } from "../src/domain/shared/dates";
import { defaultNextReview } from "../src/domain/vendors/vetting";

type Ctx = { adminId: string; publishStandards: boolean };

const UNCHECKED = "Periyar Wellness House (demo)";

export async function seedStandards(prisma: PrismaClient, ctx: Ctx) {
  const today = keralaDay(new Date());

  // --- Vetting --------------------------------------------------------------------
  const vendors = await prisma.vendor.findMany({
    where: { name: { endsWith: "(demo)", not: UNCHECKED }, vettings: { none: {} } },
    select: { id: true },
  });
  const visited = addDays(today, -60);
  await prisma.vendorVetting.createMany({
    data: vendors.map((v) => ({
      vendorId: v.id,
      visitedInPersonAt: visited,
      visitedBy: "Priya Menon (demo)",
      licenceChecked: true,
      licenceReference: "DEMO-LIC-0001",
      insuranceSeen: true,
      notes: "Demo record. Not a real inspection.",
      nextReviewDue: defaultNextReview(visited),
      recordedById: ctx.adminId,
    })),
  });

  // --- SOP summaries --------------------------------------------------------------
  const standards = [
    {
      key: "PROVIDER_VETTING" as const,
      title: "Provider vetting (demo)",
      summary:
        "Before we suggest a provider, someone from our team visits in person, checks their licence and sees their insurance. We repeat the visit every year. (Demo text.)",
    },
    {
      key: "COMPLAINTS" as const,
      title: "Complaints (demo)",
      summary:
        "Every complaint has a named owner and a date we respond by. Agencies see the complaints on their own trips and our response. (Demo text.)",
    },
  ];
  for (const s of standards) {
    await prisma.standardSummary.upsert({
      where: { key: s.key },
      update: {},
      create: { ...s, version: "0.1", publishedAt: ctx.publishStandards ? addDays(today, -7) : null, updatedById: ctx.adminId },
    });
  }

  // --- Complaints -----------------------------------------------------------------
  const george = await prisma.trip.findFirst({
    where: { client: { email: "george.hall@example.com" }, status: "COMPLETED", complaints: { none: {} } },
    select: { id: true },
  });
  if (george) {
    await prisma.complaint.create({
      data: {
        tripId: george.id,
        raisedBy: "AGENCY",
        summary: "The airport driver arrived 30 minutes late and nobody told the agency (demo).",
        status: "RESPONDED",
        ownerId: ctx.adminId,
        responseDueOn: addDays(today, -35),
        response: "We apologised, changed the transfer company's pickup rule and now message the agency when a driver is late (demo).",
        respondedAt: addDays(today, -36),
        createdById: ctx.adminId,
      },
    });
  }

  const hannah = await prisma.trip.findFirst({
    where: { client: { email: "hannah.lee@example.com" }, status: "IN_PROGRESS", complaints: { none: {} } },
    select: { id: true },
  });
  if (hannah) {
    await prisma.complaint.create({
      data: {
        tripId: hannah.id,
        raisedBy: "TRAVELLER",
        summary: "Room was not ready on arrival; waited two hours in the lobby (demo).",
        ownerId: ctx.adminId,
        responseDueOn: addDays(today, 2),
        createdById: ctx.adminId,
      },
    });
  }
}
