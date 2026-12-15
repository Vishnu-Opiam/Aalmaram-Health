import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { Prisma } from "@prisma/client";
import { prisma, resetDatabase, vetted } from "./helpers";
import { loadLibrary, loadPlace, loadPlaces } from "@/domain/trips/queries";
import { loadClientFeed } from "@/domain/feed/queries";
import { componentSchema } from "@/lib/validation/schemas";

/**
 * Pivot rule: outside admin, a health or wellness vendor is never named until
 * it has agreed to be listed; heritage and culture places are public.
 */
describe("vendor listing consent (integration)", () => {
  beforeEach(resetDatabase);
  afterAll(async () => {
    await resetDatabase();
    await prisma.$disconnect();
  });

  async function setup() {
    const wellness = await prisma.module.create({ data: { name: "Wellness & Spa" } });
    const culture = await prisma.module.create({ data: { name: "Heritage & Culture" } });
    const cat = await prisma.catalogue.create({ data: { moduleId: wellness.id, name: "Ayurveda Programmes" } });
    const secret = await prisma.vendor.create({
      data: { ...vetted(),
        name: "Secret Ayurveda House (demo)",
        slug: "secret-ayurveda-house-demo",
        moduleId: wellness.id,
        placeType: "Ayurveda centre",
        hqCity: "Kochi",
        description: "Secret Ayurveda House (demo) has run since 1990.",
        website: "https://secret.example",
        highlights: ["Secret Ayurveda House (demo) is family run"],
      },
    });
    const consented = await prisma.vendor.create({
      data: { ...vetted(), name: "Listed Spa (demo)", slug: "listed-spa-demo", moduleId: wellness.id, listingConsentAt: new Date() },
    });
    const museum = await prisma.vendor.create({ data: { ...vetted(), name: "Old Fort Museum (demo)", slug: "old-fort-museum-demo", moduleId: culture.id } });
    await prisma.component.create({
      data: {
        vendorId: secret.id,
        catalogueId: cat.id,
        name: "Abhyanga",
        kind: "WELLNESS",
        price: new Prisma.Decimal(3000),
        currency: "INR",
        durationMinutes: 60,
        clientFacingDescription: "An oil massage.",
      },
    });
    return { secret, consented, museum };
  }

  it("masks unconsented vendors in places, the library and lookups", async () => {
    const { secret } = await setup();
    const places = await loadPlaces();
    const text = JSON.stringify(places);
    expect(text).not.toContain("Secret Ayurveda House");
    expect(text).not.toContain("secret.example");
    expect(text).not.toContain("secret-ayurveda-house");
    expect(places.map((p) => p.name)).toEqual(expect.arrayContaining(["Ayurveda centre, Kochi", "Listed Spa (demo)", "Old Fort Museum (demo)"]));

    expect(JSON.stringify(await loadLibrary())).not.toContain("Secret Ayurveda House");

    // The real slug no longer finds it; the opaque one does, still masked.
    expect(await loadPlace("secret-ayurveda-house-demo")).toBeNull();
    const masked = await loadPlace(`p-${secret.id}`);
    expect(masked?.name).toBe("Ayurveda centre, Kochi");
    expect(masked?.description).toBeNull();
    expect(masked?.website).toBeNull();
    expect(await loadPlace("listed-spa-demo")).not.toBeNull();
  });

  it("names the vendor once it consents", async () => {
    const { secret } = await setup();
    await prisma.vendor.update({ where: { id: secret.id }, data: { listingConsentAt: new Date() } });
    expect((await loadPlace("secret-ayurveda-house-demo"))?.name).toBe("Secret Ayurveda House (demo)");
  });

  it("keeps an unconsented vendor's own posts out of the client feed", async () => {
    const { secret, museum } = await setup();
    await prisma.feedPost.createMany({
      data: [
        { source: "VENDOR_INSTAGRAM", vendorId: secret.id, caption: "secret post", link: "https://x/1", publishedAt: new Date() },
        { source: "VENDOR_INSTAGRAM", vendorId: museum.id, caption: "museum post", link: "https://x/2", publishedAt: new Date() },
        { source: "NEWS", caption: "news", link: "https://x/3", publishedAt: new Date() },
      ],
    });
    const captions = (await loadClientFeed()).map((p) => p.caption).sort();
    expect(captions).toEqual(["museum post", "news"]);
  });
});

describe("consultations only", () => {
  const base = {
    vendorId: "v",
    catalogueId: "c",
    name: "x",
    price: "10",
    durationMinutes: "30",
    clientFacingDescription: "x",
  };
  it("refuses a procedure kind at the form boundary", () => {
    expect(componentSchema.safeParse({ ...base, kind: "PROCEDURE" }).success).toBe(false);
    expect(componentSchema.safeParse({ ...base, kind: "CONSULTATION", specialty: "HEART" }).success).toBe(true);
    expect(componentSchema.safeParse({ ...base, kind: "WELLNESS", specialty: "HEART" }).success).toBe(false);
  });

  it("refuses a procedure kind in the database", async () => {
    await expect(
      prisma.$executeRawUnsafe(`SELECT 'PROCEDURE'::"ComponentKind"`),
    ).rejects.toThrow();
  });
});
