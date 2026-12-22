import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * AC9 golden path, on seeded data: every demo vendor is checked in person
 * except Periyar Wellness House (demo); two SOP summaries are published;
 * George Hall's finished Harbour & Hill trip has an answered complaint.
 */

const PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? "Aalmaram!Demo1";
const CHECKED = "Licensed providers, checked in person";

test.use({ contextOptions: { reducedMotion: "reduce" } });

const content = (page: Page) => page.locator("main:not([aria-busy])");

test("vetting turns on the trust line, standards publish, and complaints reach the agency", async ({ page, browser }) => {
  page.on("dialog", (d) => void d.accept());
  await page.goto("/login");
  await page.getByLabel("Email").fill("rm@aalmaram.test");
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin$/);

  await test.step("one unchecked provider keeps the trust line off", async () => {
    await page.goto("/health-check");
    await expect(page.locator("[data-cue=trust-strip]").first()).toContainText("NABL");
    await expect(page.locator("[data-cue=trust-strip]").first()).not.toContainText(CHECKED);
  });

  await test.step("record the visits; every provider is checked and the site says so", async () => {
    await page.goto("/admin/vendors");
    // Periyar is unchecked in the seed; vendors other specs created through the UI are too.
    const uncheckedRows = page.getByRole("row").filter({ hasText: "Not checked" });
    await expect(uncheckedRows.first()).toBeVisible(); // evaluateAll does not wait for the streamed table
    const unchecked = await uncheckedRows
      .getByRole("link")
      .evaluateAll((links) => [...new Set(links.map((a) => (a as HTMLAnchorElement).pathname).filter((p) => p.startsWith("/admin/vendors/")))]);
    for (const path of unchecked) {
      await page.goto(path);
      const vetting = page.locator("#vetting");
      await expect(vetting).toContainText("Not checked");
      await vetting.getByLabel("Visited by").fill("Arjun Nair (demo)");
      await vetting.getByLabel("Licence checked").check();
      await vetting.getByRole("button", { name: "Record visit" }).click();
      await expect(page.locator("#vetting")).toContainText("Checked in person", { timeout: 30_000 });
    }

    await page.goto("/admin/standards");
    await expect(content(page)).toContainText("bookable providers are checked in person");
    await page.goto("/health-check");
    await expect(page.locator("[data-cue=trust-strip]").first()).toContainText(CHECKED);
  });

  await test.step("publish a standard; Is it safe? shows it", async () => {
    await page.goto("/admin/standards");
    const card = page.locator("#DATA_HANDLING");
    await card.getByLabel("Summary").fill("We ask only for what a trip needs, and keep it only as long as the trip needs it (demo).");
    await card.getByRole("button", { name: "Save" }).click();
    // A saved form reloads the page (refreshUrl adds ?u=).
    await expect(page).toHaveURL(/[?&]u=/, { timeout: 30_000 });
    await page.locator("#DATA_HANDLING").getByRole("button", { name: "Publish" }).click();
    await expect(page.locator("#DATA_HANDLING")).toContainText("Published", { timeout: 30_000 });

    await page.goto("/is-it-safe");
    const standards = page.locator("#standards");
    await expect(standards).toContainText("Data handling");
    await expect(standards).toContainText("keep it only as long as the trip needs it");
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    expect(violations.map((v) => v.id)).toEqual([]);
  });

  await test.step("log a complaint on an agency trip; health wording is refused", async () => {
    await page.goto("/admin/trips");
    // Follow the href: a click that lands mid-hydration is sometimes dropped (see inventory.spec).
    await page.goto((await page.getByRole("link", { name: "Backwaters and a health check" }).first().getAttribute("href"))!);
    const complaints = page.locator("#complaints");
    await complaints.getByLabel("What it is about").fill("He felt unwell and the boat left without him");
    await complaints.getByRole("button", { name: "Log complaint" }).click();
    await expect(page.getByText(/Leave out health details/)).toBeVisible({ timeout: 30_000 });
    await complaints.getByLabel("What it is about").fill("The houseboat left 20 minutes early (demo)");
    await complaints.getByRole("button", { name: "Log complaint" }).click();
    await expect(page.locator("#complaints")).toContainText("The houseboat left 20 minutes early (demo)", { timeout: 30_000 });
    await expect(page.locator("#serious-findings")).toBeVisible();
  });

  await test.step("the agency sees the complaint, its owner and the date, and no checklist", async () => {
    const agency = await (await browser.newContext()).newPage();
    await agency.goto("/agency/sign-in");
    await agency.getByLabel("Email").fill("owner@harbourhill.test");
    await agency.getByLabel("Password").fill(PASSWORD);
    await agency.getByRole("button", { name: "Sign in" }).click();
    await agency.waitForURL(/\/agency$/);
    await agency.getByRole("link", { name: "Trips" }).click();
    await agency.getByRole("link", { name: "Backwaters and a health check" }).click();
    const list = agency.locator("#complaints");
    await expect(list).toContainText("The houseboat left 20 minutes early (demo)");
    await expect(list).toContainText("respond by");
    await expect(content(agency)).not.toContainText("Serious findings");
    await agency.goto("/agency/package");
    await expect(agency.locator("#standards")).toContainText("Data handling");
  });
});
