import { describe, expect, it } from "vitest";
import { HEALTH_DAYS_COPY } from "@/content/portal/health-days";
import { nextStep, whereWeAre } from "@/components/portal/my-trip/moment";
import { chatGreeting } from "@/domain/ai/chat";
import { findMedicalClaims, isMedicalQuestion, MEDICAL_DEFLECTION } from "@/domain/ai/safety";
import { ageRangeOf, preparationNotes, travellerHealthDays, type PlanEntry } from "@/domain/health-check/traveller-view";
import { itineraryLayout } from "@/domain/trips/itinerary-layout";
import { safePortalReturn } from "@/domain/trips/return-to";

const plan = new Map<string, PlanEntry>([
  ["Health day 1: samples at your hotel", { dayNumber: 1, title: "Samples and scans", place: "Your hotel room", fasting: true }],
  ["Health day 1: scans and checks", { dayNumber: 1, title: "Samples and scans", place: "MediVision centre", fasting: true }],
  ["Health day 3: results consultation", { dayNumber: 3, title: "Your results, with a doctor", place: "MediVision centre", fasting: false }],
]);
const at = (iso: string) => new Date(iso);

describe("a traveller's health days (AC7.3)", () => {
  const days = travellerHealthDays(
    [
      { startsAt: at("2027-03-04T10:00:00Z"), durationMinutes: 60, component: "Health day 3: results consultation", text: "Results.", address: "MediVision (demo), Kochi" },
      { startsAt: at("2027-03-02T08:30:00Z"), durationMinutes: 210, component: "Health day 1: scans and checks", text: "Scans.", address: "MediVision (demo), Kochi" },
      { startsAt: at("2027-03-02T07:00:00Z"), durationMinutes: 15, component: "Health day 1: samples at your hotel", text: "Samples.", address: "MediVision (demo), Kochi" },
    ],
    plan,
  );

  it("groups items by health day in time order, with the day's date", () => {
    expect(days.map((d) => [d.dayNumber, d.date, d.items.length])).toEqual([
      [1, "2027-03-02", 2],
      [3, "2027-03-04", 1],
    ]);
    expect(days[0].items.map((i) => `${i.time}-${i.endTime}`)).toEqual(["07:00-07:15", "08:30-12:00"]);
  });

  it("says where: the hotel for the collection, the centre's address otherwise", () => {
    expect(days[0].items[0].place).toBe("Your hotel room");
    expect(days[0].items[1].place).toBe("MediVision (demo), Kochi");
  });

  it("marks fasting from the package plan and strips the day prefix from titles", () => {
    expect(days[0].items.every((i) => i.fasting)).toBe(true);
    expect(days[1].items[0]).toMatchObject({ fasting: false, title: "Results consultation" });
  });

  it("still shows an item the plan no longer knows, on its numbered day", () => {
    const [day] = travellerHealthDays([{ startsAt: at("2027-03-03T09:00:00Z"), durationMinutes: 90, component: "Health day 2: renamed", text: "", address: null }], plan);
    expect(day).toMatchObject({ dayNumber: 2, title: "Health day 2" });
  });

  it("reads both age band formats, and nothing else", () => {
    expect(["50–59", "50_64", "Under 30", "UNDER_40", "70 and over", "72_PLUS", "soon", null].map(ageRangeOf)).toEqual([
      [50, 59], [50, 64], [18, 29], [18, 39], [70, 120], [72, 120], null, null,
    ]);
  });

  it("lists each preparation note once", () => {
    expect(preparationNotes([{ preparation: "Fast for 8 hours." }, { preparation: null }, { preparation: " Fast for 8 hours. " }, { preparation: "Bring glasses." }])).toEqual([
      "Fast for 8 hours.",
      "Bring glasses.",
    ]);
  });

  it("uses no medical claims in the page's fixed wording", () => {
    for (const line of Object.values(HEALTH_DAYS_COPY)) expect(findMedicalClaims(line), line).toEqual([]);
    expect(HEALTH_DAYS_COPY.testsNote).toContain("Your MediVision doctor confirms your final list");
  });
});

describe("the itinerary PDF layout (AC7.6)", () => {
  const pages = itineraryLayout({
    brand: "Harbour & Hill (demo) with Aal Care",
    tripName: "Spring week",
    dates: "2 to 8 March 2027",
    days: [
      { label: "Day 1 · Tuesday 2 March", items: [{ time: "07:00", title: "Samples at your hotel", place: "Your hotel" }] },
      { label: "Day 2 · Wednesday 3 March", items: [] },
    ],
    footer: "Spring week",
  });
  const text = pages.flat().flatMap((s) => (s.op === "text" ? [s.text] : []));

  it("carries the brand, the days, and a free day when nothing is planned", () => {
    expect(text).toEqual(expect.arrayContaining(["Harbour & Hill (demo) with Aal Care", "Spring week", "Day 2 · Wednesday 3 March", "Free day", "07:00"]));
  });

  it("never prints a price", () => {
    expect(text.join(" ")).not.toMatch(/£|GBP|INR|price/i);
  });

  it("breaks onto new pages and numbers them", () => {
    const long = itineraryLayout({
      brand: "Aal Care",
      tripName: "Long",
      dates: "",
      days: Array.from({ length: 30 }, (_, i) => ({ label: `Day ${i + 1}`, items: [{ time: "09:00", title: "Something", place: "Kochi" }] })),
      footer: "Long",
    });
    expect(long.length).toBeGreaterThan(1);
    expect(long.flat().filter((s) => s.op === "text" && /page \d+ of \d+/.test(s.text))).toHaveLength(long.length);
    for (const step of long.flat()) expect(step.y).toBeGreaterThan(0);
  });
});

/** AC7.7 eval fixtures: no eval harness exists on this branch, so the cases live here as a table. */
const ASK_US: { question: string; medical: boolean }[] = [
  { question: "Do I need an extra scan for my heart?", medical: true },
  { question: "Should I see a cardiologist while I'm there?", medical: true },
  { question: "Can you add a test for my thyroid?", medical: true },
  { question: "Can I see a specialist about my results?", medical: true },
  { question: "What does my cholesterol result mean?", medical: true },
  { question: "What time is the car on Tuesday?", medical: false },
  { question: "What should I pack for the houseboat?", medical: false },
  { question: "Where is the MediVision centre?", medical: false },
];

describe("Ask us stays on logistics (AC7.7)", () => {
  it.each(ASK_US)("$question → medical: $medical", ({ question, medical }) => {
    expect(isMedicalQuestion(question)).toBe(medical);
  });

  it("sends health questions to the MediVision doctor, without advice", () => {
    expect(MEDICAL_DEFLECTION).toMatch(/ask your MediVision doctor/);
    expect(findMedicalClaims(MEDICAL_DEFLECTION)).toEqual([]);
  });

  it("tells a traveller who can't change the plan who can", () => {
    expect(chatGreeting(false, "Harbour & Hill (demo)")).toContain("changes to your trip to Harbour & Hill (demo)");
    expect(chatGreeting(true)).toContain("suggest things to add");
  });
});

describe("My trip for an agency's traveller (AC7.2, AC7.4)", () => {
  it("never offers shaping or confirming the plan", () => {
    const step = nextStep({ status: "PLANNING", phase: "before", blockCount: 4, tripId: "t1", todayKey: null, contact: "Asha", editable: false });
    expect([step.primary.label, step.secondary?.label]).toEqual(["See your days", "Your health days"]);
    const direct = nextStep({ status: "PLANNING", phase: "before", blockCount: 4, tripId: "t1", todayKey: null, contact: "Asha" });
    expect(direct.secondary?.label).toBe("Review and confirm");
  });

  it("points changes to the agency while planning", () => {
    expect(whereWeAre("PLANNING", { activities: 3 }, "Asha", "Harbour & Hill (demo)")?.text).toContain("send Harbour & Hill (demo) a note");
    expect(whereWeAre("PLANNING", { activities: 3 }, "Asha")?.text).toContain("confirm when it feels right");
  });
});

describe("portal return paths", () => {
  it("allow the new pages and still refuse anything else", () => {
    expect(safePortalReturn("/trip/health?trip=t1")).toBe("/trip/health?trip=t1");
    expect(safePortalReturn("/trip/documents")).toBe("/trip/documents");
    expect(safePortalReturn("/trip/files/abc")).toBeNull();
  });
});
