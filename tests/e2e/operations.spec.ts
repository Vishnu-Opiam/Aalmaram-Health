import { expect, test, type Locator, type Page } from "@playwright/test";

/**
 * AC5 golden path, on the seeded "Spring health check week" (Harbour & Hill
 * (demo), being booked: two health-day bookings confirmed, one requested and
 * overdue, one not requested). Staff find the late one on the ops board, draft
 * and send the missing request, record both confirmations; the trip becomes
 * READY and the agency sees it on its timeline.
 */

const PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? "Aalmaram!Demo1";

async function clickAndSettle(page: Page, target: Locator) {
  const before = page.url();
  await target.click();
  await page.waitForURL((url) => url.toString() !== before, { timeout: 30_000 });
  await page.waitForLoadState("load");
}

test("staff chase a late booking, send the last request and the trip becomes ready", async ({ page, browser }) => {
  page.on("dialog", (dialog) => dialog.accept());
  await page.goto("/login");
  // The seeded case manager, not the admin: six specs signing in as one account inside five minutes trip its login limit.
  await page.getByLabel("Email").fill("rm@aalmaram.test");
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin$/);

  await test.step("the ops board shows the late booking and the follow-up task", async () => {
    await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Operations" }).click();
    await expect(page.getByRole("heading", { name: "Operations" })).toBeVisible();
    await expect(page.getByRole("list", { name: "Overdue bookings" })).toContainText("Spring health check week");
    await expect(page.getByRole("region", { name: /Tasks for Priya Menon/ })).toContainText("Chase the vendor");
    await page.getByRole("link", { name: "Spring health check week" }).first().click();
    await expect(page.getByRole("heading", { name: "Booking and operations" })).toBeVisible();
  });

  const pending = page.getByRole("listitem", { name: /^Booking: Health day 3/ });
  const late = page.getByRole("listitem", { name: /^Booking: Health day 2/ });

  await test.step("draft the missing request with AI and send it", async () => {
    await pending.getByText("Request to the vendor").click();
    await clickAndSettle(page, pending.getByRole("button", { name: "Draft the request (AI)" }));
    await expect(pending.getByLabel("Message")).toHaveValue(/\{\{guest\}\}/);
    await clickAndSettle(page, pending.getByRole("button", { name: "Send to bookings@medivision.example" }));
    await expect(pending.getByText("Requested", { exact: true })).toBeVisible();
  });

  await test.step("record both confirmations; the trip is ready", async () => {
    for (const booking of [late, pending]) {
      await booking.getByText("Record the vendor’s answer").click();
      await booking.getByLabel("Vendor reference").fill("MV-E2E-1");
      await clickAndSettle(page, booking.getByRole("button", { name: "Record" }));
    }
    await expect(page.getByText("Ready").first()).toBeVisible();
    await expect(page.getByRole("region", { name: /Booking and operations/ }).or(page.locator("#operations"))).toContainText("Everything is booked");
    await expect(page.getByRole("alert").filter({ hasText: "open task" })).toHaveCount(0);
  });

  await test.step("the agency sees progress, not internals", async () => {
    const agency = await (await browser.newContext()).newPage();
    await agency.goto("/agency/sign-in");
    await agency.getByLabel("Email").fill("owner@harbourhill.test");
    await agency.getByLabel("Password").fill(PASSWORD);
    await agency.getByRole("button", { name: "Sign in" }).click();
    await agency.waitForURL(/\/agency$/);
    await agency.getByRole("link", { name: "Trips" }).click();
    await agency.getByRole("link", { name: "Spring health check week" }).click();
    const ops = agency.locator("#operations");
    await expect(ops.getByRole("list", { name: "Trip timeline" })).toContainText("Everything is booked");
    await expect(ops).toContainText("Priya Menon (demo admin)");
    await expect(ops).not.toContainText("MV-E2E-1");
    await expect(ops).not.toContainText("bookings@medivision.example");
  });
});
