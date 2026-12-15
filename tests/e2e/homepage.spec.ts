import { expect, test } from "@playwright/test";

/** Visitors land on the public homepage, not the staff sign-in. */
test("homepage says what we offer and why to trust it, and keeps the price hidden until approved", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Kerala");
  await expect(page.getByText("We are a concierge, not a clinic.")).toBeVisible();
  await expect(page.locator("[data-cue=trust-strip]").first()).toContainText("NABL");
  for (const name of [
    "What's tested",
    "Your week",
    "We arrange. MediVision's doctors decide.",
    "What you take home",
    "Is this right for you?",
    "Kerala's history and culture",
    "For travel agencies",
    "Questions people ask",
  ]) {
    await expect(page.getByRole("heading", { level: 2, name, exact: true })).toBeAttached();
  }
  await expect(page.locator("[data-cue=three-plus-four]")).toContainText("3 days · Health");

  // The health check price stays off the site until it is approved in the claim registry.
  await expect(page.getByRole("heading", { name: "What it costs" })).toHaveCount(0);
  await expect(page.locator("[data-cue=two-numbers]")).toHaveCount(0);
  await expect(page.locator("body")).not.toContainText("€");

  await page.getByText("Is the first conversation really free?").click();
  await expect(page.getByText("about 20 minutes with a person on our team")).toBeVisible();
  await page.getByRole("link", { name: "Staff sign-in" }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test("each section offers at most one primary action", async ({ page }) => {
  for (const path of ["/", "/health-check", "/your-week", "/how-it-works", "/is-it-safe", "/why-kerala", "/about", "/for-travel-agencies"]) {
    await page.goto(path);
    const counts = await page.locator("main section").evaluateAll((sections) =>
      sections.map((s) => s.querySelectorAll(":scope [data-cta=primary]").length),
    );
    expect(Math.max(0, ...counts), path).toBeLessThanOrEqual(1);
  }
});

test("a visitor asks for a free conversation in one click from the header", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("banner").getByRole("link", { name: /free conversation/i }).click();
  await expect(page).toHaveURL(/\/talk$/);
  await expect(page.getByRole("link", { name: "privacy notice" })).toHaveAttribute("href", "/privacy");

  await page.getByRole("button", { name: "Ask for my free conversation" }).click();
  await expect(page.getByText("Please correct the highlighted fields.")).toBeFocused();
  await expect(page.getByText("Choose where you live.")).toBeVisible();

  await page.getByLabel("Your name").fill("E2E Visitor (demo)");
  await page.getByLabel("Email").fill(`e2e-${Date.now()}@example.com`);
  await page.getByLabel("Where you live").selectOption("United Kingdom");
  await page.getByLabel("Best time to talk").selectOption("Weekday mornings");
  await page.getByLabel("Wellness & Ayurveda").check();
  await page.getByLabel(/You may contact me/).check();
  await page.getByRole("button", { name: "Ask for my free conversation" }).click();

  await expect(page).toHaveURL(/\/talk\/thanks$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("we will be in touch");
});

test("every page is one click from the menu", async ({ page }) => {
  // Seven items need a wide screen; narrower ones get the Menu button.
  await page.setViewportSize({ width: 1600, height: 900 });
  for (const [link, path, h1, h2] of [
    ["The Health Check", "/health-check", "The Health Check", "The tests"],
    ["Your week", "/your-week", "Your week", "How a week can look"],
    ["How it works", "/how-it-works", "How it works", "Four steps, one person beside you"],
    ["Is it safe?", "/is-it-safe", "Is it safe?", "What NABL accreditation means"],
    ["Why Kerala", "/why-kerala", "Why Kerala", "Why come here for a health check"],
    ["About", "/about", "About Aal Care", "Our clinical partner"],
    ["For travel agencies", "/for-travel-agencies", "For travel agencies", "Become a partner"],
  ]) {
    await page.goto("/");
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: link, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(h1);
    await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: link, exact: true })).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("heading", { level: 2, name: h2, exact: true })).toBeVisible();
  }
});

test("on a phone, the Menu button opens every page", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("navigation", { name: "Menu" }).getByRole("link", { name: "For travel agencies" }).click();
  await expect(page).toHaveURL(/\/for-travel-agencies$/);
});

test("a visitor browsing the public site gets no cookies and no analytics (ACX.7)", async ({ page, context }) => {
  const hosts = new Set<string>();
  page.on("request", (r) => hosts.add(new URL(r.url()).host));
  for (const path of ["/", "/health-check", "/about", "/talk"]) {
    await page.goto(path);
    await expect(page.locator("main")).toBeVisible();
  }
  // Only sign-in sets a cookie (the three httpOnly sessions). A banner is needed the day this fails.
  expect(await context.cookies()).toEqual([]);
  const own = new URL(page.url()).host;
  expect([...hosts].filter((h) => h !== own && h !== "images.unsplash.com")).toEqual([]);
});

test("the old safety page redirects to Is it safe?", async ({ page }) => {
  const response = await page.goto("/safety");
  expect(response?.url()).toMatch(/\/is-it-safe$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Is it safe?");
});

test("an agency asks to become a partner, and staff see the request", async ({ page }) => {
  const agency = `E2E Agency ${Date.now()} (demo)`;
  await page.goto("/for-travel-agencies");
  await page.getByRole("link", { name: "Become a partner" }).first().click();
  await expect(page).toHaveURL(/#become-a-partner$/);

  await page.getByRole("button", { name: "Become a partner" }).click();
  await expect(page.getByText("Please correct the highlighted fields.")).toBeFocused();

  await page.getByLabel("Agency name").fill(agency);
  await page.getByLabel("Your name").fill("E2E Agent (demo)");
  await page.getByLabel("Work email").fill(`agency-${Date.now()}@example.com`);
  await page.getByLabel("Clients who might be interested").selectOption("1 to 5 a year");
  await page.getByLabel(/You may contact me about working together/).check();
  await page.getByRole("button", { name: "Become a partner" }).click();
  await expect(page).toHaveURL(/\/for-travel-agencies\/thanks$/);

  await page.goto("/login");
  await page.getByLabel("Email").fill("admin@aalmaram.test");
  await page.getByLabel("Password").fill("Aalmaram!Demo1");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(/\/admin/);
  await page.goto("/admin/agency-enquiries");
  await expect(page.getByText(agency)).toBeVisible();
});
