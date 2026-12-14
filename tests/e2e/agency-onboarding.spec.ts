import fs from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";

/**
 * AC3 golden path: an agency asks to become a partner on the site → staff
 * qualify the request and create the agency (its owner is invited) → the owner
 * opens the emailed link, chooses a password, accepts the agreement → the
 * agency is active, and staff see it so.
 *
 * The invite link is read from `.mail.log`, which the server's log transport
 * writes in the repository root.
 */

const RUN = Date.now();
const AGENCY = `E2E Partner ${RUN} (demo)`;
const OWNER = "E2E Owner (demo)";
const OWNER_EMAIL = `owner-${RUN}@example.com`;
const PASSWORD = `Agency-e2e-${RUN}`;

async function signInAsAdmin(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(process.env.SEED_ADMIN_EMAIL ?? "admin@aalmaram.test");
  await page.getByLabel("Password").fill(process.env.SEED_ADMIN_PASSWORD ?? "Aalmaram!Demo1");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(/\/admin/);
}

function inviteLinkFor(email: string): string | null {
  const log = path.join(process.cwd(), ".mail.log");
  if (!fs.existsSync(log)) return null;
  const messages = fs.readFileSync(log, "utf8").split("──────────── EMAIL").filter((m) => m.includes(`To:      ${email}`));
  return messages.at(-1)?.match(/https?:\/\/\S+\/agency\/invite\/[A-Za-z0-9_-]+/)?.[0] ?? null;
}

test("an agency goes from a partner request to an active account", async ({ page, browser }) => {
  page.on("dialog", (dialog) => dialog.accept());

  await page.goto("/for-travel-agencies#become-a-partner");
  await page.getByLabel("Agency name").fill(AGENCY);
  await page.getByLabel("Your name").fill(OWNER);
  await page.getByLabel("Work email").fill(OWNER_EMAIL);
  await page.getByLabel("Clients who might be interested").selectOption("1 to 5 a year");
  await page.getByLabel(/You may contact me about working together/).check();
  await page.getByRole("button", { name: "Become a partner" }).click();
  await expect(page).toHaveURL(/\/for-travel-agencies\/thanks$/);

  await signInAsAdmin(page);
  await page.goto("/admin/agency-enquiries");
  const request = page.locator("li", { hasText: AGENCY });
  await request.getByRole("button", { name: "Qualified" }).click();
  await expect(request.getByRole("button", { name: "Create agency" })).toBeVisible();
  await request.getByRole("button", { name: "Create agency" }).click();
  await expect(page).toHaveURL(/\/admin\/agencies\/[a-z0-9]+$/);
  await expect(page.getByRole("heading", { name: AGENCY })).toBeVisible();
  await expect(page.getByText("Onboarding", { exact: true })).toBeVisible();
  await expect(page.getByText(OWNER_EMAIL)).toBeVisible();
  const agencyUrl = page.url();

  await expect.poll(() => inviteLinkFor(OWNER_EMAIL)).not.toBeNull();
  const link = new URL(inviteLinkFor(OWNER_EMAIL)!);

  // The owner, in their own browser.
  const owner = await (await browser.newContext()).newPage();
  await owner.goto(link.pathname);
  await expect(owner.getByRole("heading", { name: `Welcome, ${OWNER}` })).toBeVisible();
  await owner.getByLabel("New password").fill(PASSWORD);
  await owner.getByLabel("Type it again").fill(PASSWORD);
  await owner.getByRole("button", { name: "Set password and continue" }).click();
  await expect(owner).toHaveURL(/\/agency\/agreement$/);
  await owner.getByLabel(/I accept the agreement/).check();
  await owner.getByRole("button", { name: "Accept and continue" }).click();
  await expect(owner).toHaveURL(/\/agency$/);
  await expect(owner.getByRole("heading", { name: "Hello, E2E" })).toBeVisible();

  // The link works once: anyone else opening it later is turned away.
  const stranger = await (await browser.newContext()).newPage();
  await stranger.goto(link.pathname);
  await expect(stranger.getByRole("heading", { name: "This link has expired" })).toBeVisible();

  await page.goto(agencyUrl);
  await expect(page.getByText("Active", { exact: true }).first()).toBeVisible();
  await expect(page.getByText(/Version 2026-12-holding, accepted by E2E Owner/)).toBeVisible();
});
