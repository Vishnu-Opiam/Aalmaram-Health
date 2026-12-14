import type { PrismaClient } from "@prisma/client";

/**
 * Sample weeks around the health days (AC2.8): the site's "Your week" and the
 * AI drafter's starting point. Demo components only; staff build real ones in
 * /admin/health-check once real partners have bookable experiences.
 */
const WEEKS: {
  name: string;
  description: string;
  days: { day: number; title: string; components: string[]; note?: string; photo?: string }[];
}[] = [
  {
    name: "History and culture",
    description: "Fort Kochi's old streets, a Kathakali night and a day on the backwaters, around the three health days.",
    days: [
      { day: 1, title: "Arrive and rest", components: ["Airport transfer, Kochi"], note: "Someone meets you at the airport. A quiet first evening by the water.", photo: "nets" },
      { day: 2, title: "Fort Kochi on foot", components: ["Fort Kochi Heritage Walking Tour"], note: "Chinese fishing nets, Dutch and Portuguese buildings and the spice streets.", photo: "kochi" },
      { day: 6, title: "Kerala's stage and kitchen", components: ["Kerala Home Cooking Workshop", "Kathakali Performance with Make-Up Demonstration"], note: "A cooking class in a family kitchen, then Kathakali by lamplight.", photo: "kathakaliStage" },
      { day: 7, title: "The backwaters", components: ["Private Backwater Day Cruise"], note: "A slow day on the water, watching village life go by.", photo: "houseboat" },
      { day: 8, title: "Fly home", components: ["Airport transfer, Kochi"], note: "Back to the airport, with your reports in hand.", photo: "prow" },
    ],
  },
  {
    name: "Backwaters and Ayurveda",
    description: "Slow mornings on the water and an Ayurveda afternoon, with the health days in the middle of the week.",
    days: [
      { day: 1, title: "Arrive and rest", components: ["Airport transfer, Kochi"], note: "A slow first day before anything else.", photo: "lake" },
      { day: 2, title: "A village by canoe", components: ["Sunrise Canoe Village Tour"], note: "Narrow canals at sunrise, by canoe.", photo: "canal" },
      { day: 6, title: "An Ayurveda afternoon", components: ["Abhyanga Full-Body Treatment"], note: "A consultation and an oil massage, with time to do very little.", photo: "dhara" },
      { day: 7, title: "Into the spice hills", components: ["Spice Plantation Walk"], note: "Cool air and walks between the spice gardens.", photo: "tea" },
      { day: 8, title: "Fly home", components: ["Airport transfer, Kochi"], note: "Back to the airport, with your reports in hand.", photo: "prow" },
    ],
  },
];

export async function seedWeekTemplates(prisma: PrismaClient) {
  const components = new Map(
    (await prisma.component.findMany({ where: { status: "ACTIVE" }, select: { id: true, name: true } })).map((c) => [c.name, c.id]),
  );
  for (const [i, w] of WEEKS.entries()) {
    const days = w.days.map((d) => ({
      day: d.day,
      title: d.title,
      note: d.note ?? null,
      photo: d.photo ?? null,
      componentIds: d.components.map((n) => components.get(n)).filter((id): id is string => Boolean(id)),
    }));
    const data = { description: w.description, totalDays: 8, healthStartDay: 3, days, sortOrder: i };
    await prisma.weekTemplate.upsert({ where: { name: w.name }, update: data, create: { name: w.name, ...data } });
  }
}
