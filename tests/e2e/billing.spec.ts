import { expect, test, type Locator, type Page } from "@playwright/test";

/**
 * AC6 golden path, on the seeded "Autumn reset week" (Harbour & Hill (demo),
 * approved, waiting for its invoice): staff assign the case manager, issue
 * the invoice and record the deposit, and booking starts by itself. The
 * agency finds the invoice under Billing and downloads the PDF.
 */

const PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? "Aalmaram!Demo1";

async function clickAndSettle(page: Page, target: Locator) {
  const before = page.url();
  await target.click();
  await page.waitForURL((url) => url.toString() !== before, { timeout: 30_000 });
  await page.waitForLoadState("load");
}

test("staff issue the invoice, the deposit starts booking, and the agency downloads the PDF", async ({ page, browser }) => {
  page.on("dialog", (dialog) => dialog.accept());
  await page.goto("/login");
  await page.getByLabel("Email").fill("admin@aalmaram.test");
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin$/);

  await page.goto("/admin/ops");
  await page.getByRole("link", { name: "Autumn reset week" }).first().click();
  const billing = page.locator("#billing");
  await expect(billing).toContainText("No invoice yet.");

  await test.step("assign the case manager and issue the invoice", async () => {
    await page.getByLabel("Case manager").selectOption({ label: "Priya Menon (demo admin)" });
    await clickAndSettle(page, page.getByRole("button", { name: "Save team" }));
    await expect(page.locator("#operations")).toContainText("Issue the invoice first.");
    await clickAndSettle(page, billing.getByRole("button", { name: "Issue invoice" }));
    await expect(billing.getByText(/^Invoice AAL-\d{4}-\d{4}$/)).toBeVisible();
    await expect(page.locator("#operations")).toContainText("Waiting for the deposit");
  });

  await test.step("record the deposit; booking starts by itself", async () => {
    const deposit = (await billing.getByText(/^Deposit £/).textContent())!.match(/£([\d,]+\.\d\d)/)![1].replace(/,/g, "");
    await billing.getByText("Record a payment").click();
    await billing.getByLabel("Amount (£)").fill(deposit);
    await clickAndSettle(page, billing.getByRole("button", { name: "Record payment" }));
    await expect(billing).toContainText("Part paid");
    await expect(page.locator("#operations")).toContainText(/Booking started\. 0 of \d+ confirmed/);
  });

  await test.step("the agency sees the invoice and downloads the PDF", async () => {
    const agency = await (await browser.newContext()).newPage();
    await agency.goto("/agency/sign-in");
    await agency.getByLabel("Email").fill("owner@harbourhill.test");
    await agency.getByLabel("Password").fill(PASSWORD);
    await agency.getByRole("button", { name: "Sign in" }).click();
    await agency.waitForURL(/\/agency$/);
    await agency.getByRole("navigation", { name: "Agency" }).getByRole("link", { name: "Billing" }).click();
    const row = agency.getByRole("row", { name: /Autumn reset week/ });
    await expect(row).toContainText("Part paid");
    await row.getByRole("link").click();
    await expect(agency.getByRole("article")).toContainText("Our fee");
    await expect(agency.getByRole("article")).toContainText("sort code 00-00-00");
    const [download] = await Promise.all([agency.waitForEvent("download"), agency.getByRole("link", { name: "Download PDF" }).click()]);
    expect(download.suggestedFilename()).toMatch(/^AAL-\d{4}-\d{4}\.pdf$/);
  });
});
