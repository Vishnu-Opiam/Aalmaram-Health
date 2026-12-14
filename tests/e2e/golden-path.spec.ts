import { expect, test, type Locator, type Page } from "@playwright/test";

/**
 * THE golden path (class diagram v1).
 *
 * Admin signs in → creates a client → creates their trip → records the
 * trip's requirements → places the health core in the builder → invites the
 * client. Client opens their link → lands on My trip (next step, health
 * appointments, contact) → opens Day by day → cannot touch the health core →
 * adds a dinner (Culture → Restaurants → a time) → the total updates → moves
 * it to another day with buttons → asks the assistant → reviews and
 * confirms. Admin sees the trip waiting for payment.
 */

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? "admin@aalmaram.test";
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? "Aalmaram!Demo1";

const RUN = Date.now();
const CLIENT_NAME = `Golden Path Client ${RUN}`;
const CLIENT_EMAIL = `golden.path.${RUN}@example.com`;
const TRIP_NAME = `Golden path trip ${RUN}`;
const CLIENT_PASSWORD = `Golden-path-${RUN}`;

function isoDay(offset: number): string {
  const now = new Date();
  const base = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return new Date(base + offset * 86_400_000).toISOString().slice(0, 10);
}

const DAY_1 = isoDay(60);
const DAY_2 = isoDay(61);
const DAY_3 = isoDay(62);

async function signInAsAdmin(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(ADMIN_EMAIL);
  await page.getByLabel("Password").fill(ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

/** Every mutation navigates to a fresh URL once it has committed. */
async function clickAndSettle(page: Page, target: Locator) {
  const before = page.url();
  await target.click();
  await page.waitForURL((url) => url.toString() !== before, { timeout: 30_000 });
  await page.waitForLoadState("load");
}

/** Opens the "+" at the start of a day and adds an experience from the library. */
async function addFromLibrary(
  page: Page,
  day: string,
  path: [string, string, string],
  opts: { branch?: string; time: string },
) {
  await page.locator(`#day-${day}`).getByRole("button", { name: /^Add something on day/ }).first().click();
  // Staff open it inline in the day; the client's board opens it in a sheet.
  const panel = page.getByRole("region", { name: "Add to this day" });
  // Suggestions may list the same experience; browse the library explicitly.
  const browse = panel.getByRole("region", { name: "Browse" });
  await browse.getByRole("button", { name: path[0], exact: true }).click();
  await browse.getByRole("button", { name: path[1], exact: true }).click();
  await browse.getByRole("button", { name: new RegExp(`^${path[2]}`) }).click();
  if (opts.branch) await panel.getByRole("combobox").selectOption({ label: opts.branch });
  await panel.getByLabel("Start time").fill(opts.time);
  await clickAndSettle(page, panel.getByRole("button", { name: "Add to day" }));
}

test.describe.configure({ mode: "serial" });

test("golden path: trip → health core → client builds → confirm", async ({ page, browser }) => {
  let tripUrl = "";

  await test.step("admin creates a client and their trip", async () => {
    await signInAsAdmin(page);
    await page.goto("/admin/clients/new");
    await page.getByLabel("Full name").fill(CLIENT_NAME);
    await page.getByLabel("Email").fill(CLIENT_EMAIL);
    await page.getByLabel("Country").fill("Germany");
    await page.getByRole("button", { name: "Create client" }).click();
    await expect(page).toHaveURL(/\/admin\/clients\/(?!new)[a-z0-9]+$/, { timeout: 30_000 });

    // A client without trips opens the new-trip form straight away.
    await page.getByLabel("Trip name").fill(TRIP_NAME);
    await page.getByLabel("Start date").fill(DAY_1);
    await page.getByLabel("End date").fill(isoDay(66));
    await page.getByLabel("Travellers").fill("2");
    await page.getByRole("button", { name: "Create trip" }).click();
    await expect(page).toHaveURL(/\/admin\/trips\/[a-z0-9]+$/, { timeout: 30_000 });
    await expect(page.getByRole("heading", { name: TRIP_NAME })).toBeVisible();
    tripUrl = page.url();
  });

  await test.step("admin records requirements and interests", async () => {
    await page.getByLabel("Summary").fill("A preventive check-up, then a slow week of culture and rest.");
    await expect(page.locator('input[name^="mix."]')).toHaveCount(0);
    await page.getByLabel("History").check();
    await page.getByLabel("Backwaters").check();
    await clickAndSettle(page, page.getByRole("button", { name: "Save requirements" }));
    await expect(page.getByLabel("History")).toBeChecked();
    await expect(page.getByLabel("Backwaters")).toBeChecked();
  });

  await test.step("admin places the health core at a chosen branch", async () => {
    // MediVision has one centre, so there is no branch to choose.
    await addFromLibrary(page, DAY_1, ["Health & Medical", "Health check", "Health day 1: scans and checks"], {
      time: "08:00",
    });
    const block = page.locator(`#day-${DAY_1} article`, { hasText: "Health day 1: scans and checks" });
    await expect(block).toContainText("Health core");
  });

  await test.step("admin creates the client's portal login", async () => {
    await page.getByRole("link", { name: CLIENT_NAME }).click();
    await page.getByLabel("Password").fill(CLIENT_PASSWORD);
    await clickAndSettle(page, page.getByRole("button", { name: "Create login" }));
    await expect(page.getByRole("button", { name: "Reset password" })).toBeVisible();
  });

  const client = await (await browser.newContext()).newPage();

  await test.step("a wrong password is refused without saying which part was wrong", async () => {
    await client.goto("/trip");
    await expect(client).toHaveURL(/\/trip\/sign-in$/);
    await client.getByLabel("Email").fill(CLIENT_EMAIL);
    await client.getByLabel("Password").fill("not-the-password");
    await client.getByRole("button", { name: "Sign in" }).click();
    await expect(client.getByText("That email and password combination is not recognised.")).toBeVisible();
  });

  await test.step("client signs in and lands on My trip", async () => {
    await client.getByLabel("Password").fill(CLIENT_PASSWORD);
    await client.getByRole("button", { name: "Sign in" }).click();
    await expect(client).toHaveURL(/\/trip$/, { timeout: 30_000 });
    await expect(client.getByRole("link", { name: "My trip", exact: true })).toHaveAttribute("aria-current", "page");
    await expect(client.getByRole("heading", { name: TRIP_NAME })).toBeVisible();
    await expect(client.getByRole("region", { name: "What happens next" })).toContainText("Plan your days");
    await expect(client.getByRole("region", { name: "Arranged for you" })).toContainText("Health day 1: scans and checks");
    await expect(client.getByRole("region", { name: "Your personal contact" })).toBeVisible();
    await expect(client.getByText(/Kathakali performance/).first()).toBeVisible();
    await client.getByRole("link", { name: /Plan my days/ }).click();
    await expect(client).toHaveURL(/\/trip\/itinerary/);
    await expect(client.getByRole("heading", { name: TRIP_NAME })).toBeVisible();
  });

  await test.step("client explores what is on offer and reads about a provider", async () => {
    await client.getByRole("link", { name: "Explore", exact: true }).click();
    await expect(client).toHaveURL(/\/trip\/explore/);
    await client.getByRole("button", { name: "Heritage & Culture" }).click();
    await expect(client.getByRole("button", { name: /Health day 1: scans and checks/ })).toHaveCount(0);
    await client.getByRole("button", { name: "Everything" }).click();
    await client.getByLabel("Search experiences").fill("blood");
    await client.getByRole("button", { name: /^Health day 1: scans and checks\. Open details/ }).click();
    const sheet = client.getByRole("dialog");
    await expect(sheet).toContainText("About Backwater Diagnostics Centre (demo)");
    await client.goBack();
    await expect(client.getByRole("dialog")).toHaveCount(0);
    await expect(client).toHaveURL(/\/trip\/explore/);
    await client.getByRole("link", { name: "Day by day", exact: true }).click();
    await expect(client).toHaveURL(/\/trip\/itinerary/);
  });

  const card = (day: string, title: string) =>
    client.locator(`#day-${day}`).getByRole("button", { name: new RegExp(`${title}.*Open details`) });

  await test.step("the health core is fixed for the client; Back closes the details", async () => {
    await card(DAY_1, "Health day 1: scans and checks").click();
    const sheet = client.getByRole("dialog");
    await expect(sheet).toContainText("Your team arranged this");
    await expect(sheet.getByRole("button", { name: /Remove from my trip/ })).toHaveCount(0);
    await expect(sheet.getByRole("button", { name: /Change day or time/ })).toHaveCount(0);
    await client.goBack();
    await expect(client.getByRole("dialog")).toHaveCount(0);
    await expect(client).toHaveURL(/\/trip\/itinerary/);
    await expect(card(DAY_1, "Health day 1: scans and checks")).toHaveAccessibleName(/arranged for you/);
  });

  await test.step("client adds a dinner and sees the total update", async () => {
    await client.locator(`#day-${DAY_2}`).getByRole("button", { name: /^Add something to Day/ }).click();
    const panel = client.getByRole("region", { name: "Add to this day" });
    await panel.getByRole("button", { name: /^Culture & sights/ }).click();
    await panel.getByRole("button", { name: "Restaurants", exact: true }).click();
    await panel.getByRole("button", { name: /^Dinner at Malabar Spice Table/ }).click();
    await panel.getByLabel("Or a time of your choice").fill("19:30");
    await clickAndSettle(client, panel.getByRole("button", { name: "Add to my trip" }));
    await expect(card(DAY_2, "Dinner at Malabar Spice Table")).toContainText("19:30");
    await expect(card(DAY_2, "Dinner at Malabar Spice Table")).toContainText("Just added");
    // Priced for two: one table for the two travellers.
    await card(DAY_2, "Dinner at Malabar Spice Table").click();
    await expect(client.getByRole("dialog")).toContainText("€35.00");
    await client.getByRole("dialog").getByRole("button", { name: "Close" }).click();
    await expect(client.getByRole("region", { name: "Trip total" })).toContainText("€35.00");
  });

  await test.step("client moves the dinner to another day, no dragging", async () => {
    await card(DAY_2, "Dinner at Malabar Spice Table").click();
    const sheet = client.getByRole("dialog");
    await sheet.getByRole("button", { name: "Change day or time" }).click();
    await sheet.getByRole("radio", { name: /^Day 3\b/ }).check({ force: true });
    await clickAndSettle(client, sheet.getByRole("button", { name: "Save the change" }));
    await expect(card(DAY_3, "Dinner at Malabar Spice Table")).toContainText("19:30");
    await expect(card(DAY_3, "Dinner at Malabar Spice Table")).toContainText("Moved here");
    await expect(client.locator(`#day-${DAY_2}`).getByRole("button", { name: /Open details/ })).toHaveCount(0);
  });

  await test.step("client tells the assistant what they love and adds its idea", async () => {
    await client.getByRole("link", { name: "Ask us", exact: true }).click();
    await expect(client).toHaveURL(/\/trip\/chat/);
    await client.getByLabel("Your message").fill("I love this art. Can I see Kathakali?");
    await client.getByRole("button", { name: "Send" }).click();
    const ideas = client.getByRole("list", { name: "Ideas from the assistant" });
    await expect(ideas).toContainText("Kathakali Performance");
    await ideas.getByRole("button", { name: "Add to my trip" }).first().click();
    await clickAndSettle(client, ideas.getByRole("button", { name: "Day 4" }));
    await expect(client).toHaveURL(/\/trip\/itinerary/);
    await expect(card(isoDay(63), "Kathakali Performance")).toContainText("18:30");
  });

  await test.step("client asks the assistant to suggest things for the free days", async () => {
    await client.getByRole("link", { name: "Ask us", exact: true }).click();
    for (const text of ["I'd like a check-up while I'm there.", "Slowly please, with free afternoons.", "Some yoga would be nice."]) {
      await client.getByLabel("Your message").fill(text);
      await client.getByRole("button", { name: "Send" }).click();
      await expect(client.getByText(text)).toBeVisible();
    }
    await clickAndSettle(client, client.getByRole("button", { name: "Suggest things for my free days" }));
    await expect(client).toHaveURL(/\/trip\/itinerary/);
    await expect(client.getByRole("button", { name: /, a suggestion\./ }).first()).toBeVisible();
    // The health core and the client's own choices survive the AI draft.
    await expect(card(DAY_1, "Health day 1: scans and checks")).toBeVisible();
    await expect(card(DAY_3, "Dinner at Malabar Spice Table")).toBeVisible();
  });

  await test.step("client reviews the whole trip and confirms", async () => {
    await client.getByRole("link", { name: /Review and confirm/ }).first().click();
    await expect(client).toHaveURL(/\/trip\/itinerary\/confirm/);
    await expect(client.getByRole("heading", { name: "Review your trip" })).toBeVisible();
    await expect(client.getByRole("region", { name: "Everything in your trip" })).toContainText("Dinner at Malabar Spice Table");
    await clickAndSettle(client, client.getByRole("button", { name: "Yes, confirm my trip" }));
    await expect(client).toHaveURL(/\/trip\?/);
    await expect(client.getByRole("region", { name: "What happens next" })).toContainText("Thank you for confirming");
    await client.getByRole("link", { name: "Day by day", exact: true }).click();
    await expect(card(DAY_1, "Health day 1: scans and checks")).toHaveAccessibleName(/Confirmed — we are booking it/);
    await expect(client.getByRole("button", { name: /^Add something/ })).toHaveCount(0);
  });

  await test.step("admin sees the trip awaiting payment", async () => {
    await page.goto(tripUrl);
    await expect(page.getByText("The client confirmed this itinerary")).toBeVisible();
    await expect(page.getByText("Awaiting payment").first()).toBeVisible();
  });

  await test.step("staff assign a case manager and start booking", async () => {
    await page.getByLabel("Case manager").selectOption({ label: "Priya Menon (demo admin)" });
    await clickAndSettle(page, page.getByRole("button", { name: "Save team" }));
    // This legacy direct trip has no proposal to invoice, so an admin lets booking start without the deposit.
    page.once("dialog", (d) => d.accept());
    await clickAndSettle(page, page.getByRole("button", { name: "Start booking without the deposit" }));
    page.once("dialog", (d) => d.accept());
    await clickAndSettle(page, page.getByRole("button", { name: "Start booking", exact: true }));
    await expect(page.getByText(/Booking started\. 0 of \d+ confirmed/)).toBeVisible();
  });

  await test.step("staff record a booking and the client sees the green tick", async () => {
    const block = page.locator(`#day-${DAY_1} article`, { hasText: "Health day 1: scans and checks" });
    await block.getByLabel("Booking").selectOption("CONFIRMED");
    await clickAndSettle(page, block.getByRole("button", { name: "Save" }));
    await client.reload();
    await expect(card(DAY_1, "Health day 1: scans and checks")).toHaveAccessibleName(/Booked and ready/);
    await expect(client.getByRole("region", { name: "Trip total" })).toContainText("1 of");
  });
});
