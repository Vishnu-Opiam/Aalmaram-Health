import "server-only";
import { claim } from "@/content/claims";
import { HOME } from "@/content/site/home";
import { indicativeTests } from "@/domain/health-check/eligibility";
import { ageRangeOf, preparationNotes, travellerHealthDays, type PlanEntry } from "@/domain/health-check/traveller-view";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { healthDaysOf, loadPackage } from "./health-check-package";

/**
 * A traveller's Health days (AC7.2, AC7.3): their placed health-day items, an
 * indicative test list for their sex and age band, preparation, the
 * questionnaire flag, and approved wording only. Explicit selects: no prices.
 */
export async function loadHealthDays(tripId: string, clientId: string) {
  const [trip, client, pkg] = await Promise.all([
    prisma.trip.findFirst({
      where: { id: tripId, clientId },
      select: {
        questionnaireCompletedAt: true,
        itinerary: {
          select: {
            items: {
              where: { source: "PACKAGE" },
              orderBy: { startsAt: "asc" },
              select: {
                startsAt: true,
                component: { select: { name: true, durationMinutes: true, clientFacingDescription: true } },
                branch: { select: { name: true, addressLine: true, city: true, postcode: true } },
              },
            },
          },
        },
      },
    }),
    prisma.client.findUnique({ where: { id: clientId }, select: { sex: true, ageBand: true } }),
    loadPackage(),
  ]);
  if (!trip) return null;

  const plan = new Map<string, PlanEntry>();
  for (const day of pkg ? healthDaysOf(pkg) : []) {
    for (const item of day.items) {
      if (item.component) plan.set(item.component, { dayNumber: day.dayNumber, title: day.title, place: item.place, fasting: Boolean(item.fasting) });
    }
  }
  const days = travellerHealthDays(
    (trip.itinerary?.items ?? []).map((i) => ({
      startsAt: i.startsAt,
      durationMinutes: i.component.durationMinutes,
      component: i.component.name,
      text: i.component.clientFacingDescription,
      address: i.branch ? [i.branch.name, i.branch.addressLine, i.branch.city, i.branch.postcode].filter(Boolean).join(", ") : null,
    })),
    plan,
  );

  const tests = (pkg?.tests ?? []).map((t) => ({
    name: t.name,
    plainName: t.plainName,
    whatItTellsYou: t.whatItTellsYou,
    tier: t.tier,
    doctorAdvisedOnly: t.doctorAdvisedOnly,
    sortOrder: t.sortOrder,
    preparation: t.preparation,
    rules: t.rules.map((r) => ({ sex: r.sex, minAge: r.minAge, maxAge: r.maxAge, historyFlag: r.historyFlag, note: r.note })),
  }));
  const age = ageRangeOf(client?.ageBand ?? null);
  const personal = client?.sex && age ? indicativeTests(tests, { sex: client.sex, age }) : null;
  const essential = personal?.essential ?? tests.filter((t) => t.tier === "ESSENTIAL");

  return {
    days,
    personalised: personal !== null,
    tests: {
      essential,
      forYou: personal?.forYou ?? [],
      ifDoctorAdvises: personal?.ifDoctorAdvises ?? [],
    },
    preparation: preparationNotes([...essential, ...(personal?.forYou.map((f) => f.test) ?? [])]),
    questionnaire: { done: trip.questionnaireCompletedAt !== null, url: env().MEDIVISION_QUESTIONNAIRE_URL ?? null },
    takeHome: HOME.takeHome.items,
    resultsDirect: claim("resultsDirect"),
    closerLook: claim("seriousFindings"),
  };
}

export type HealthDaysView = NonNullable<Awaited<ReturnType<typeof loadHealthDays>>>;
