import { expect, test } from "@playwright/test";

/**
 * AC4 golden path: an agency adds a traveller, plans a 7-day trip, places the
 * health days, adds its own stay and selling price, and shares the proposal;
 * the traveller opens the link, sees only the selling price and confirms; the
 * agency approves and the trip waits for payment.
 *
 * Signs in as the seeded demo agency owner (Harbour & Hill Travel (demo)).
 */

const RUN = Date.now();
const TRAVELLER = `E2E Traveller ${RUN} (demo)`;
const TRIP = `E2E week ${RUN}`;

const isoInDays = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

test("an agency builds a week, shares a proposal, the traveller confirms, the agency approves", async ({ page, browser }) => {
  page.on("dialog", (dialog) => dialog.accept());

  await page.goto("/agency/sign-in");
  await page.getByLabel("Email").fill("owner@harbourhill.test");
  await page.getByLabel("Password").fill(process.env.SEED_ADMIN_PASSWORD ?? "Aalmaram!Demo1");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(/\/agency$/);

  await test.step("add a traveller, with no health details asked", async () => {
    await page.getByRole("link", { name: "Travellers" }).click();
    await page.getByRole("link", { name: "Add a traveller" }).click();
    await expect(page.getByText("We do not collect health details.")).toBeVisible();
    await page.getByLabel("Full name").fill(TRAVELLER);
    await page.getByLabel("Email").fill(`traveller-${RUN}@example.com`);
    await page.getByLabel("Sex").selectOption("FEMALE");
    await page.getByRole("button", { name: "Add traveller" }).click();
    await expect(page).toHaveURL(/\/agency\/trips\/new\?traveller=/);
  });

  await test.step("plan a 7-day trip", async () => {
    await expect(page.getByRole("combobox", { name: "Traveller", exact: true })).toHaveValue(/.+/);
    await page.getByLabel("Trip name").fill(TRIP);
    await page.getByLabel("Arrival day").fill(isoInDays(40));
    await page.getByLabel("Departure day").fill(isoInDays(46));
    await page.getByLabel("Interests").fill("history, food");
    await page.getByRole("button", { name: "Create trip" }).click();
    await expect(page).toHaveURL(/\/agency\/trips\/[a-z0-9]+$/, { timeout: 30_000 });
    await expect(page.getByRole("heading", { name: TRIP })).toBeVisible();
  });

  await test.step("place the health days: locked blocks in the plan", async () => {
    await page.getByRole("button", { name: "Place the health days" }).click();
    await expect(page.getByText(/Day 1 is/)).toBeVisible();
    const healthBlock = page.locator("#itinerary article", { hasText: "Health day 1: scans and checks" });
    await expect(healthBlock).toBeVisible();
    await expect(healthBlock.getByRole("button", { name: /Remove/ })).toHaveCount(0);
  });

  await test.step("add an own-supplier stay and a selling price", async () => {
    await page.getByLabel("What it is").fill("Stay: E2E Lagoon Villa (demo)");
    await page.getByLabel("Your cost (£)").fill("640");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page.locator("#suppliers")).toContainText("Stay: E2E Lagoon Villa (demo)");
    await expect(page.locator("#pricing")).toContainText("£640.00");

    await page.getByLabel("Your selling price for the trip (£)").fill("2875");
    await page.getByRole("button", { name: "Save selling price" }).click();
    await expect(page.locator("#pricing")).toContainText("Your margin");
  });

  let link = "";
  await test.step("share the proposal and get its link once", async () => {
    await page.getByRole("button", { name: "Share proposal" }).click();
    const field = page.getByLabel("Proposal link");
    await expect(field).toBeVisible();
    link = await field.inputValue();
    expect(link).toMatch(/\/proposal\/[A-Za-z0-9_-]{43}$/);
  });

  await test.step("the traveller sees the plan and only the selling price, and confirms", async () => {
    const traveller = await (await browser.newContext()).newPage();
    await traveller.goto(new URL(link).pathname);
    await expect(traveller.getByRole("heading", { name: TRIP })).toBeVisible();
    await expect(traveller.getByText("Harbour & Hill", { exact: false }).first()).toBeVisible();
    await expect(traveller.getByText("£2,875")).toBeVisible();
    await expect(traveller.getByText("Stay: E2E Lagoon Villa (demo)")).toBeVisible();
    await expect(traveller.getByText("£640")).toHaveCount(0);
    await expect(traveller.getByText(/Aal Care fee|margin|clinic cost/i)).toHaveCount(0);

    await traveller.getByRole("button", { name: "Confirm this plan" }).click();
    await expect(traveller.getByText("Please read and accept the terms to confirm.")).toBeVisible();
    await traveller.getByLabel(/I have read the points above/).check();
    await traveller.getByRole("button", { name: "Confirm this plan" }).click();
    await expect(traveller.getByRole("heading", { name: "You have confirmed this plan" })).toBeVisible();
  });

  await test.step("the agency approves: the plan locks and the trip awaits payment", async () => {
    await page.reload();
    await expect(page.getByText(/confirmed the proposal/)).toBeVisible();
    await page.getByRole("button", { name: "Approve" }).click();
    await expect(page.getByText("Awaiting payment").first()).toBeVisible();
    await expect(page.getByText("The plan is locked.")).toBeVisible();
  });
});
