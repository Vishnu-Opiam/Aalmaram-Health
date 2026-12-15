import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * AC8 golden path, on seeded data:
 * - Hannah Lee (demo traveller): direct, on day 3 of "Kochi health check and
 *   the coast", with an earlier finished trip "First week in Kerala" whose
 *   feedback gives quote consent but is not approved.
 * - George Hall (demo traveller): Harbour & Hill (demo), a finished trip with a
 *   late transfer and a referral to MediVision.
 */

const PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? "Aalmaram!Demo1";

test.use({ contextOptions: { reducedMotion: "reduce" } });

/** The page's own content: while a page streams, the loading screen's `main` (aria-busy) sits beside it. */
const content = (page: Page) => page.locator("main:not([aria-busy])");

async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(", ")}`)).toEqual([]);
}

test("a traveller sees today's plan, gives feedback and asks about another trip", async ({ page }) => {
  await page.goto("/trip/sign-in");
  await page.getByLabel("Email").fill("hannah.lee@example.com");
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/trip(\?.*)?$/, { timeout: 30_000 });

  await test.step("Today: the pickup and who to call", async () => {
    await page.getByRole("link", { name: "Today's plan" }).first().click();
    await expect(page).toHaveURL(/\/trip\/today/);
    await expect(content(page)).toContainText("day 3");
    await expect(content(page)).toContainText("Day car with driver");
    await expect(content(page).getByText(/pickup/i).first()).toBeVisible();
    await expect(content(page)).toContainText("Who to call");
    await expectAccessible(page);
  });

  await test.step("feedback on the earlier trip, with photo consent", async () => {
    await page.goto("/trip/feedback");
    await expect(content(page)).toContainText("from the last day of your trip");
    await page.getByRole("link", { name: "First week in Kerala" }).click();
    await page.getByLabel(/You may use the photos I add below/).check();
    await page.getByRole("button", { name: "Save my feedback" }).click();
    await expect(page.getByText("Thank you. Your feedback is saved.")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole("button", { name: "Add photo" })).toBeVisible();
    await expectAccessible(page);
  });

  await test.step("plan another trip goes to the team", async () => {
    await page.getByRole("button", { name: "Plan another trip" }).click();
    await expect(page.getByText("Thank you. We have passed it on.")).toBeVisible({ timeout: 30_000 });
  });
});

test("staff log an incident, approve a quote, and the agency gets a summary without medical content", async ({ page, browser }) => {
  await page.goto("/login");
  // The case manager, not the admin: the admin's login limit is shared with the other specs.
  await page.getByLabel("Email").fill("rm@aalmaram.test");
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin$/);

  await test.step("the ops board shows today and the next-trip task", async () => {
    await page.goto("/admin/ops");
    await expect(page.getByText("Pickup: Day car with driver")).toBeVisible();
    await expect(content(page)).toContainText("Plan their next trip");
  });

  await test.step("an incident note with health wording is refused; a logistics one is logged", async () => {
    await page.getByRole("link", { name: "Kochi health check and the coast" }).first().click();
    await page.getByLabel("Staff note").fill("Driver late and the guest felt unwell");
    await page.getByRole("button", { name: "Log incident" }).click();
    await expect(page.getByText(/Keep the note to logistics/)).toBeVisible({ timeout: 30_000 });
    await page.getByLabel("Staff note").fill("Driver 40 minutes late from the hotel");
    await page.getByRole("button", { name: "Log incident" }).click();
    const incidents = page.locator("#incidents");
    await expect(incidents).toContainText("Driver 40 minutes late from the hotel", { timeout: 30_000 });
    await expect(incidents.getByRole("button", { name: "Close" }).first()).toBeVisible();
  });

  await test.step("approve the consented quote; the site shows it", async () => {
    await page.goto("/admin/feedback");
    await expect(content(page)).toContainText("Not quotable");
    await page.getByRole("button", { name: "Approve for the website" }).click();
    await expect(page.getByText(/On the website as/)).toBeVisible({ timeout: 30_000 });
    await page.goto("/");
    await expect(page.getByText("Hannah, Bristol")).toBeVisible();
    await expect(page.locator("body")).not.toContainText("My GP read");
  });

  await test.step("the agency's trip summary has the referral and nothing more", async () => {
    const agency = await (await browser.newContext()).newPage();
    await agency.goto("/agency/sign-in");
    await agency.getByLabel("Email").fill("owner@harbourhill.test");
    await agency.getByLabel("Password").fill(PASSWORD);
    await agency.getByRole("button", { name: "Sign in" }).click();
    await agency.waitForURL(/\/agency$/);
    await agency.getByRole("link", { name: "Trips" }).click();
    await agency.getByRole("link", { name: "Backwaters and a health check" }).click();
    await agency.getByRole("link", { name: "Trip summary" }).click();
    const main = content(agency);
    await expect(main).toContainText("Referred to MediVision on day 4");
    await expect(main).toContainText("Late transfer on day 1: resolved");
    await expect(main).toContainText("They are not part of this summary.");
    const pdf = await agency.request.get(agency.url() + "/pdf");
    expect(pdf.status()).toBe(200);
    expect(pdf.headers()["content-type"]).toContain("application/pdf");
  });
});
