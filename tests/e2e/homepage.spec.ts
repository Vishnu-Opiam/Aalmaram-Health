import { expect, test } from "@playwright/test";

/** Visitors land on the public homepage, not the staff sign-in. */
test("homepage says what we offer, who does the medicine and what we still owe, and invents no price", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Kerala");
  await expect(page.getByText("Aal Care gives no medical advice, diagnosis or treatment.").first()).toBeVisible();
  await expect(page.getByText("No health check can rule out every condition").first()).toBeVisible();
  await expect(page.locator("main")).toContainText("certificate MC-8072");
  for (const name of [
    "What you can check, and what we don’t have yet",
    "Seven days, three of them for your health",
    "What the health check includes",
    "We arrange the week. MediVision’s doctors do the medicine.",
    "What you take home",
    "What it costs",
    "Then choose your story",
    "If a result needs attention",
    "Is it right for you?",
    "Getting here",
    "Questions people ask",
  ]) {
    await expect(page.getByRole("heading", { level: 2, name, exact: true })).toBeAttached();
  }

  // No price until one is confirmed in the admin; the gap is labelled, never filled.
  await expect(page.locator("#price")).toContainText("To come: Price to be confirmed");
  await expect(page.locator("#price")).not.toContainText("£");

  await page.getByText("When do I get my results?").click();
  await expect(page.getByText("On day 3, from a doctor, in person.")).toBeVisible();
  await page.getByRole("link", { name: "Walk the week first" }).first().click();
  await expect(page).toHaveURL(/\/experience$/);
});

test("homepage puts its words and structured data in the first response, with scripts off", async ({ browser, request }) => {
  const html = await (await request.get("/")).text();
  const data = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)![1]);
  expect(data["@graph"].map((n: { "@type": string }) => n["@type"])).toEqual(["Organization", "WebSite", "WebPage", "Service"]);

  const page = await (await browser.newContext({ javaScriptEnabled: false })).newPage();
  await page.goto("/");
  for (const text of ["A doctor explains every result", "Heritage", "British citizens need a visa for India"]) await expect(page.getByText(text).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Ask for my free call" })).toBeVisible();
});

test("the hero island is always there: less motion shows the picture at once, a missing film only delays it", async ({ page }) => {
  const picture = page.locator(".hp-isle .hp-living img");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(picture).toHaveCSS("opacity", "1", { timeout: 1000 });
  await expect(page.locator("[data-living]")).toHaveCount(0);

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.route("**/hero-island-build-*", (route) => route.abort());
  await page.goto("/");
  // Either the page's own picture, or the canvas once the water has started drawing it.
  await expect(async () => {
    const drawn = await page.locator(".hp-isle .hp-living[data-living]").count();
    expect(drawn || Number(await picture.evaluate((el) => getComputedStyle(el).opacity))).toBe(1);
  }).toPass({ timeout: 6000 });
});

test("a film cut off half way leaves the finished picture, not half an island", async ({ page }) => {
  await page.route("**/hero-island-build-*", async (route) => {
    const body = await (await route.fetch()).body();
    await route.fulfill({ status: 200, contentType: "application/octet-stream", body: body.subarray(0, body.length * 0.6) });
  });
  const film = page.waitForResponse(/hero-island-build-/, { timeout: 8000 }).catch(() => null);
  await page.goto("/");
  test.skip(!(await film), "no WebGL here, so no film was asked for");
  // The middle of the canopy, which the first 60 percent of the film does not have.
  const canopy = () => page.locator(".hp-isle canvas").evaluate((el) => {
    const c = el as HTMLCanvasElement;
    return c.getContext("2d")!.getImageData(c.width * 0.5, c.height * 0.2, 1, 1).data[3];
  });
  await expect.poll(canopy, { timeout: 8000 }).toBe(255);
});

test("every homepage link goes somewhere real", async ({ page, request }) => {
  await page.goto("/");
  const links = await page.locator("a[href]").evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute("href")!))]);
  for (const href of links.filter((h) => h.startsWith("#"))) await expect(page.locator(href), href).toHaveCount(1);
  for (const href of links.filter((h) => h.startsWith("/"))) expect((await request.get(href)).status(), href).toBe(200);
});

test("homepage fits its screen at every width", async ({ page }) => {
  for (const width of [360, 768, 1440, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    expect(await page.evaluate(() => document.documentElement.scrollWidth), String(width)).toBeLessThanOrEqual(width);
  }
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

test("a visitor asks for a free call from the homepage", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("banner").getByRole("link", { name: /free/i }).click();
  await expect(page).toHaveURL(/#call$/);
  const form = page.locator("#call");
  await expect(form.getByRole("link", { name: "Privacy notice" })).toHaveAttribute("href", "/privacy");

  await form.getByRole("button", { name: "Ask for my free call" }).click();
  await expect(page.getByText("Please correct the highlighted fields.")).toBeVisible();
  await expect(form.getByLabel("Your name")).toBeFocused();
  await expect(page.getByText("Choose where you live.")).toBeVisible();

  await form.getByLabel("Your name").fill("E2E Visitor (demo)");
  await form.getByLabel("Email").fill(`e2e-${Date.now()}@example.com`);
  await form.getByLabel("Where you live").selectOption("United Kingdom");
  await form.getByLabel("Best time to talk").selectOption("Weekday mornings");
  await form.getByLabel(/You may contact me/).check();
  await form.getByRole("button", { name: "Ask for my free call" }).click();

  await expect(page).toHaveURL(/\/thank-you$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("We’ll be in touch");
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
    await page.goto("/talk");
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: link, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(h1);
    await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: link, exact: true })).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("heading", { level: 2, name: h2, exact: true })).toBeVisible();
  }
});

test("on a phone, the Menu button opens every page", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/talk");
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("navigation", { name: "Menu" }).getByRole("link", { name: "For travel agencies" }).click();
  await expect(page).toHaveURL(/\/for-travel-agencies$/);
});

test("a visitor browsing the public site gets no cookies and no analytics (ACX.7)", async ({ page, context }) => {
  const hosts = new Set<string>();
  page.on("request", (r) => hosts.add(new URL(r.url().replace(/^blob:/, "")).host));
  for (const path of ["/", "/experience", "/health-check", "/about", "/talk"]) {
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
