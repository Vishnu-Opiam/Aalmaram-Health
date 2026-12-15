import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * AC7 traveller portal, on seeded travellers:
 * - Maya Brooks: Harbour & Hill (demo), co-branded, trip being booked.
 * - Fiona Grant: Northlight Journeys (demo), own brand, no trip yet.
 * - Elena Fischer: direct, planning.
 * Each page also gets an axe check (AC7.9).
 */

const PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? "Aalmaram!Demo1";

// Reduced motion, as many older travellers set it: entry fades finish at once, so axe measures settled colours.
test.use({ contextOptions: { reducedMotion: "reduce" } });

async function signIn(page: Page, email: string) {
  await page.goto("/trip/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/trip(\?.*)?$/, { timeout: 30_000 });
}

/** The page's own content: while a page streams, the loading screen's `main` (aria-busy) sits beside it. */
const content = (page: Page) => page.locator("main:not([aria-busy])");

async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(", ")}`)).toEqual([]);
}

test("an agency's traveller sees their agency's brand, no prices, and asks the agency for changes", async ({ page }) => {
  await signIn(page, "maya.brooks@example.com");
  const header = page.getByRole("banner");
  await expect(header.getByRole("link", { name: /Harbour & Hill.*my trip/ })).toBeVisible();
  await expect(header).toContainText("with Aal Care");
  await expect(page).toHaveTitle(/Harbour & Hill/);
  await expect(page.getByRole("link", { name: "Explore", exact: true })).toHaveCount(0);
  await expect(content(page)).not.toContainText("£");
  await expect(content(page)).not.toContainText("€");
  await expectAccessible(page);

  await test.step("Health days", async () => {
    await page.getByRole("link", { name: "Health days", exact: true }).first().click();
    await expect(page).toHaveURL(/\/trip\/health/);
    await expect(page.getByText("Your MediVision doctor confirms your final list.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Where to be, and when" })).toBeVisible();
    await expect(page.getByText("Your medical reports come directly from MediVision.")).toBeVisible();
    await expectAccessible(page);
  });

  await test.step("Day by day: no prices, a change request instead of editing", async () => {
    await page.getByRole("link", { name: "Day by day", exact: true }).first().click();
    await expect(page).toHaveURL(/\/trip\/itinerary/);
    await expect(content(page)).not.toContainText("£");
    await expect(content(page)).not.toContainText("€");
    await page.getByLabel("What would you like to change?").fill("Could we have a later start on the last day?");
    await page.getByRole("button", { name: /^Send to Harbour & Hill/ }).click();
    await expect(page.getByText(/Sent to Harbour & Hill.*They will be in touch\./).first()).toBeVisible({ timeout: 30_000 });
    await expectAccessible(page);
  });

  await test.step("Explore is closed; Documents has the itinerary PDF", async () => {
    await page.goto("/trip/explore");
    await expect(page).toHaveURL(/\/trip\/itinerary/);
    await page.goto("/trip/documents");
    await expect(page.getByRole("heading", { name: "Medical reports" })).toBeVisible();
    const download = page.waitForEvent("download");
    await page.getByRole("link", { name: /day by day.*PDF/ }).click();
    expect((await download).suggestedFilename()).toBe("itinerary.pdf");
    await expectAccessible(page);
  });

  await test.step("Ask us", async () => {
    await page.getByRole("link", { name: "Ask us", exact: true }).first().click();
    await expect(page.getByText(/changes to your trip to Harbour & Hill/)).toBeVisible();
    await expectAccessible(page);
  });
});

test("an own-brand agency's traveller never sees Aal Care in the header", async ({ page }) => {
  await signIn(page, "fiona.grant@example.com");
  const header = page.getByRole("banner");
  await expect(header.getByRole("link", { name: /Northlight.*my trip/ })).toBeVisible();
  await expect(header).not.toContainText("Aal Care");
  await expectAccessible(page);
  await page.goto("/trip/health");
  await expect(page.getByRole("heading", { name: /being arranged/ })).toBeVisible();
});

test("a direct traveller keeps Explore and shaping their days, under Aal Care", async ({ page }) => {
  await signIn(page, "elena.fischer@example.com");
  const header = page.getByRole("banner");
  await expect(header.getByRole("link", { name: "Aal Care, my trip" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Explore", exact: true }).first()).toBeVisible();
  await page.goto("/trip/itinerary");
  await expect(page.getByLabel("What would you like to change?")).toHaveCount(0);
  await expectAccessible(page);
});
