import { PrismaClient, Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";

/**
 * Integration test harness.
 *
 * These tests run against the real PostgreSQL database used for development
 * (`npm run db:start`). Each test file cleans up the rows it creates via
 * `resetDatabase`, which truncates everything - never point DATABASE_URL at an
 * environment you care about when running the test suite.
 */
export const prisma = new PrismaClient();

export async function resetDatabase() {
  // Order matters for foreign keys; TRUNCATE ... CASCADE handles it in one go.
  await prisma.$executeRawUnsafe(`
    TRUNCATE TABLE
      "ActivityLog",
      "StandardSummary", "RateLimitBucket", "NotificationLog",
      "StoredFile",
      "BillingSettings",
      "InvoiceCounter",
      "Invoice",
      "MoneyOut",
      "CancellationQuote",
      "AgencyEnquiry",
      "Agency",
      "HealthCheckPackage",
      "FeeSchedule",
      "FxRate",
      "WeekTemplate",
      "FeedPost",
      "AiRun",
      "ChangeRequest",
      "Report",
      "ItineraryItem",
      "Itinerary",
      "Client",
      "Component",
      "Catalogue",
      "Module",
      "Vendor",
      "User"
    RESTART IDENTITY CASCADE
  `);
}

export function utcDay(iso: string) {
  return new Date(`${iso}T00:00:00.000Z`);
}

/** A current in-person check (AC9.1): only a vetted vendor's items can be added to a trip. */
export function vetted() {
  return {
    vettings: {
      create: { visitedInPersonAt: utcDay("2026-01-01"), visitedBy: "Test (demo)", licenceChecked: true, insuranceSeen: true, nextReviewDue: utcDay("2099-01-01"), recordedById: "test" },
    },
  };
}

export async function createAdmin(email = "test-admin@aalmaram.test") {
  return prisma.user.create({
    data: {
      name: "Test Admin",
      email,
      passwordHash: await bcrypt.hash("TestPassword!1", 10),
      roles: ["ADMIN"],
    },
  });
}

export async function createInventory() {
  const module = await prisma.module.create({
    data: { name: "Health & Medical", sortOrder: 0 },
  });
  const catalogue = await prisma.catalogue.create({
    data: { moduleId: module.id, name: "Diagnostics", sortOrder: 0 },
  });
  const vendor = await prisma.vendor.create({
    // Agreed to be listed, so it is named outside admin (masking has its own tests).
    data: { ...vetted(), name: "Test Diagnostics (demo)", slug: "test-diagnostics-demo", hqCity: "Kochi", phone: "+91 000", listingConsentAt: new Date() },
  });

  const component = async (name: string, price: string) =>
    prisma.component.create({
      data: {
        vendorId: vendor.id,
        catalogueId: catalogue.id,
        name,
        tags: ["test"],
        price: new Prisma.Decimal(price),
        currency: "EUR",
        durationMinutes: 60,
        clientFacingDescription: `Description for ${name}.`,
        whatsIncluded: "Item one\nItem two",
        clientDeliverable: "A written report.",
      },
    });

  return {
    module,
    catalogue,
    vendor,
    componentA: await component("Blood Panel", "185.00"),
    componentB: await component("MRI Screening", "620.00"),
  };
}

export async function createClientRecord(overrides: { email?: string; name?: string } = {}) {
  return prisma.client.create({
    data: {
      name: overrides.name ?? "Elena Fischer (demo)",
      email: overrides.email ?? `client-${Date.now()}-${Math.random()}@example.com`,
      country: "Germany",
      status: "PLANNING",
    },
  });
}

/** A trip with its (empty) itinerary, 1-10 March 2026 unless overridden. */
export async function createTrip(
  clientId: string,
  overrides: { startDate?: Date; endDate?: Date; travellers?: number } = {},
) {
  return prisma.trip.create({
    data: {
      clientId,
      name: "Test trip (demo)",
      startDate: overrides.startDate ?? utcDay("2026-03-01"),
      endDate: overrides.endDate ?? utcDay("2026-03-10"),
      travellers: overrides.travellers ?? 1,
      itinerary: { create: {} },
    },
    include: { itinerary: true },
  });
}
