import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { createAdmin, prisma, resetDatabase, vetted } from "./helpers";
import { seedPackage } from "../../prisma/seed-package";
import {
  addFee,
  addPackagePrice,
  addTestRule,
  feeInForce,
  loadPackage,
  packageMoney,
  removeTestRule,
  saveWeekTemplate,
  updatePackageTest,
} from "@/lib/services/health-check-package";
import { buildSitePackage } from "@/lib/services/site-package";
import { DOCUMENT_TOTALS } from "@/domain/health-check/package-document";

async function setup() {
  const admin = await createAdmin();
  const module = await prisma.module.create({ data: { name: "Health & Medical", sortOrder: 0 } });
  await prisma.vendor.create({
    data: { ...vetted(), name: "MediVision (demo)", slug: "medivision-demo", hqCity: "Kochi", phone: "+91 000", moduleId: module.id },
  });
  await seedPackage(prisma);
  const pkg = (await loadPackage())!;
  return { admin, pkg, actor: { id: admin.id, name: admin.name } };
}

const tomorrow = () => new Date(Date.now() + 86_400_000);

describe("health check package editor (integration)", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await resetDatabase();
    await prisma.$disconnect();
  });

  it("seeds the package document: 40 tests, the document's totals and assumed prices", async () => {
    const { pkg } = await setup();
    expect(pkg.tests).toHaveLength(40);
    expect(pkg.healthDayPlans).toHaveLength(3);
    const money = packageMoney(pkg);
    for (const m of money) {
      expect(Number(m.ukGbp)).toBe(DOCUMENT_TOTALS.ukGbp[m.variant]);
      expect(Number(m.partnerInr)).toBe(DOCUMENT_TOTALS.partnerInr[m.variant]);
      expect(m.price?.status).toBe("ASSUMED");
    }
    // Create-only: a second run leaves staff edits alone.
    await prisma.packageTest.update({ where: { id: pkg.tests[0].id }, data: { plainName: "Edited by staff" } });
    await seedPackage(prisma);
    expect((await prisma.packageTest.findUniqueOrThrow({ where: { id: pkg.tests[0].id } })).plainName).toBe("Edited by staff");
  });

  it("keeps price history: a new price is a new row and applies from its date", async () => {
    const { pkg, actor } = await setup();
    const before = packageMoney(pkg).find((m) => m.variant === "CORE")!.price!;
    await addPackagePrice({ packageId: pkg.id, variant: "CORE", partnerCostGbp: 480, status: "CONFIRMED", effectiveFrom: tomorrow(), note: null }, actor);

    const after = (await loadPackage())!;
    expect(after.prices.filter((p) => p.variant === "CORE")).toHaveLength(2);
    // Today the old price still applies; from tomorrow the confirmed one does.
    expect(packageMoney(after).find((m) => m.variant === "CORE")!.price!.id).toBe(before.id);
    const later = packageMoney(after, new Date(Date.now() + 2 * 86_400_000)).find((m) => m.variant === "CORE")!.price!;
    expect(later.status).toBe("CONFIRMED");
    expect(later.partnerCostGbp.toString()).toBe("480");
    expect(await prisma.activityLog.count({ where: { action: "package.price_added" } })).toBe(1);
  });

  it("lets an agency's own fee win over the general one", async () => {
    const { actor } = await setup();
    const { id: agencyId } = await prisma.agency.create({ data: { name: "Fee test (demo)", slug: "fee-test-demo", clientFacingName: "Fee test" } });
    await addFee({ channel: "AGENCY", amountGbp: 350, status: "CONFIRMED", effectiveFrom: new Date(0), agencyId }, actor);
    expect((await feeInForce("AGENCY", agencyId))!.amountGbp.toString()).toBe("350");
    expect((await feeInForce("AGENCY", "another-agency"))!.amountGbp.toString()).toBe("500");
    expect((await feeInForce("AGENCY"))!.amountGbp.toString()).toBe("500");
  });

  it("edits a test's wording and prices, and its rules", async () => {
    const { pkg, actor } = await setup();
    const psa = pkg.tests.find((t) => t.name === "PSA")!;
    await updatePackageTest(
      {
        testId: psa.id,
        plainName: "PSA blood test",
        whatItTellsYou: "A marker for prostate problems",
        preparation: null,
        typicalMinutes: null,
        needsFasting: false,
        doctorAdvisedOnly: false,
        ukPrivatePriceGbp: 90,
        ukSourceName: "Example clinic",
        ukSourceUrl: "https://example.com",
        partnerPriceInr: 650,
        inComparison: true,
      },
      actor,
    );
    const saved = await prisma.packageTest.findUniqueOrThrow({ where: { id: psa.id }, include: { price: true, rules: true } });
    expect(saved.whatItTellsYou).toBe("A marker for prostate problems");
    expect(saved.price?.ukPrivatePriceGbp?.toString()).toBe("90");

    await expect(addTestRule({ testId: psa.id, sex: "MALE", minAge: 70, maxAge: 60, historyFlag: null, note: null }, actor)).rejects.toThrow(/youngest age/);
    await addTestRule({ testId: psa.id, sex: "MALE", minAge: 45, maxAge: null, historyFlag: "HIGHER_RISK", note: null }, actor);
    const rules = await prisma.packageTestRule.findMany({ where: { testId: psa.id } });
    expect(rules).toHaveLength(saved.rules.length + 1);
    await removeTestRule(rules.at(-1)!.id, actor);
    expect(await prisma.packageTestRule.count({ where: { testId: psa.id } })).toBe(saved.rules.length);
  });

  it("keeps health components out of sample weeks and drops the health days", async () => {
    const { actor } = await setup();
    const healthBlock = await prisma.component.findFirstOrThrow({ where: { kind: "HEALTH_CHECK" } });
    const base = { id: null, name: "A week", description: "Example", totalDays: 8, healthStartDay: 3, status: "ACTIVE" as const };
    await expect(
      saveWeekTemplate({ ...base, days: [{ day: 1, title: "x", note: null, componentIds: [healthBlock.id] }] }, actor),
    ).rejects.toThrow(/non-health days/);
    await expect(saveWeekTemplate({ ...base, healthStartDay: 1, days: [] }, actor)).rejects.toThrow(/arrival day/);

    const saved = await saveWeekTemplate(
      { ...base, days: [{ day: 1, title: "Arrive", note: null, componentIds: [] }, { day: 4, title: "Health day", note: null, componentIds: [] }] },
      actor,
    );
    expect((saved.days as { day: number }[]).map((d) => d.day)).toEqual([1]);
  });

  it("shows the site's price only once both our price and fee are confirmed", async () => {
    const { pkg, actor } = await setup();
    const site = await buildSitePackage();
    expect(site.source).toBe("database");
    expect(site.prices).toBeNull();
    expect(site.tables.essential[0]).toEqual(["Blood pressure", "The main risk factor for heart attack and stroke"]);
    expect(site.weeks).toBeNull();

    await addPackagePrice({ packageId: pkg.id, variant: "CORE", partnerCostGbp: 450, status: "CONFIRMED", effectiveFrom: new Date(0), note: null }, actor);
    // An older confirmed row is not "in force" if a newer assumed one exists; make the confirmed one newest.
    await prisma.packagePrice.updateMany({ where: { packageId: pkg.id, status: "ASSUMED" }, data: { effectiveFrom: new Date(0) } });
    await prisma.packagePrice.updateMany({ where: { packageId: pkg.id, status: "CONFIRMED" }, data: { effectiveFrom: new Date(1000) } });
    expect((await buildSitePackage()).prices).toBeNull();

    await prisma.feeSchedule.updateMany({ where: { status: "ASSUMED" }, data: { effectiveFrom: new Date(0) } });
    await addFee({ channel: "DIRECT", amountGbp: 500, status: "CONFIRMED", effectiveFrom: new Date(2000), agencyId: null }, actor);
    expect((await buildSitePackage()).prices).toEqual({ ours: "From £950", uk: "£2,560" });
  });
});
