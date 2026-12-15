import "server-only";
import { aiItemsAwaitingReview } from "@/domain/itineraries/ai-review";
import type { ComponentKind, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { PRICE_UNIT_LABELS } from "@/domain/vendors/profile";
import { keralaDay, toDateInputValue } from "@/domain/shared/dates";
import { currentVettingWhere } from "@/domain/vendors/vetting";
import {
  blockDay,
  blockEndsAt,
  blockSpan,
  findOverlaps,
  formatTime,
  groupBlocksByDay,
  itineraryTotal,
} from "./blocks";
import { isItineraryEditable } from "./status";
import { blockProgress } from "@/domain/bookings/status";
import { mayNameVendor, placeLookup, vendorDisplayName, vendorPublicSlug } from "@/domain/vendors/listing";
import type { BranchOption, BuilderTrip, Library, LibraryComponent, Place, PlacePhoto, PlaceRef } from "./builder-view";

const branchLabel = (b: { name: string; city: string }) =>
  b.name === b.city || b.name.includes(b.city) ? b.name : `${b.name}, ${b.city}`;

const activeBranches = {
  where: { status: "ACTIVE" },
  orderBy: [{ city: "asc" }, { name: "asc" }],
  select: { id: true, name: true, city: true },
} satisfies Prisma.Vendor$branchesArgs;

// Hero first, then the gallery order.
const placePhotos = {
  orderBy: [{ isHero: "desc" }, { sortOrder: "asc" }],
  select: { url: true, alt: true, width: true, height: true, isHero: true, credit: true },
} satisfies Prisma.Vendor$photosArgs;

// Client-safe vendor fields only: never contact, phone, email, notes, website or photo sources.
// The listing fields decide whether the real name may be shown (domain/vendors/listing.ts).
const placeVendor = {
  select: {
    id: true,
    name: true,
    slug: true,
    listingConsentAt: true,
    publicName: true,
    placeType: true,
    module: { select: { name: true } },
    hqCity: true,
    description: true,
    accreditations: true,
    languages: true,
    yearEstablished: true,
    branches: activeBranches,
    photos: placePhotos,
  },
} satisfies Prisma.VendorDefaultArgs;

type PlaceVendor = Prisma.VendorGetPayload<typeof placeVendor>;

const photoView = (p: PlacePhoto): PlacePhoto => ({
  url: p.url,
  alt: p.alt,
  width: p.width,
  height: p.height,
  isHero: p.isHero,
  credit: p.credit,
});

const placeRef = (v: PlaceVendor): PlaceRef => ({
  slug: vendorPublicSlug(v),
  name: vendorDisplayName(v),
  city: v.hqCity,
  photos: v.photos.map(photoView),
});

const providerInfo = (v: PlaceVendor) => ({
  name: vendorDisplayName(v),
  // A description usually names the vendor, so a masked vendor goes without one.
  description: mayNameVendor(v) ? v.description : null,
  accreditations: v.accreditations,
  languages: v.languages,
  yearEstablished: v.yearEstablished,
});

const builderInclude = {
  itinerary: {
    include: {
      items: {
        orderBy: { startsAt: "asc" },
        include: {
          branch: { select: { id: true, name: true, city: true } },
          booking: { select: { status: true } },
          component: {
            include: {
              catalogue: { select: { name: true, module: { select: { id: true, name: true } } } },
              practitioners: {
                where: { practitioner: { status: "ACTIVE" } },
                select: {
                  practitioner: {
                    select: {
                      name: true,
                      role: true,
                      qualifications: true,
                      yearsOfExperience: true,
                      languages: true,
                    },
                  },
                },
              },
              vendor: placeVendor,
            },
          },
        },
      },
    },
  },
} satisfies Prisma.TripInclude;

/**
 * Loads a trip as the builder shows it. `clientId`, when given, scopes the
 * lookup to that client's own trips (portal); the client may only change the
 * blocks they or the AI added, never the team's health core.
 */
export async function loadBuilderTrip(
  tripId: string,
  viewer: { kind: "staff" } | { kind: "client"; clientId: string } | { kind: "agency"; agencyId: string },
): Promise<BuilderTrip | null> {
  const trip = await prisma.trip.findFirst({
    where: {
      id: tripId,
      ...(viewer.kind === "client" ? { clientId: viewer.clientId } : {}),
      ...(viewer.kind === "agency" ? { agencyId: viewer.agencyId } : {}),
    },
    include: builderInclude,
  });
  if (!trip || !trip.itinerary) return null;

  const items = trip.itinerary.items;
  // An agency's traveller sees no prices and changes nothing: the agency owns both (AC7.4, AC7.5).
  const agencyTraveller = viewer.kind === "client" && trip.agencyId !== null;
  const editable = isItineraryEditable(trip.status, trip.itinerary.confirmedAt) && !agencyTraveller;
  const overlapping = new Set(
    findOverlaps(
      items.map((i) => ({ id: i.id, startsAt: i.startsAt, durationMinutes: i.component.durationMinutes })),
    ).flat(),
  );

  const blocks = items.map((item) => {
    const c = item.component;
    return {
      startsAt: item.startsAt,
      id: item.id,
      componentId: c.id,
      title: item.customTitle?.trim() || c.name,
      day: blockDay(item.startsAt),
      time: formatTime(item.startsAt),
      endTime: formatTime(blockEndsAt(item.startsAt, c.durationMinutes)),
      durationMinutes: c.durationMinutes,
      ...blockSpan(item.startsAt, c.durationMinutes),
      addedBy: item.addedBy,
      // Staff edit anything; the package's health days are locked for everyone else.
      canEdit:
        editable &&
        (viewer.kind === "staff" || (viewer.kind === "agency" ? item.source !== "PACKAGE" : item.addedBy !== "TEAM")),
      price: agencyTraveller ? null : item.price.toString(),
      currency: item.currency,
      priceUnitLabel: PRICE_UNIT_LABELS[c.priceUnit],
      kind: c.kind,
      moduleName: c.catalogue.module.name,
      moduleId: c.catalogue.module.id,
      catalogueName: c.catalogue.name,
      description: c.clientFacingDescription,
      whatsIncluded: c.whatsIncluded,
      deliverable: c.clientDeliverable,
      recoveryMinutes: c.recoveryTimeMinutes,
      branchId: item.branchId,
      branchLabel: item.branch ? branchLabel(item.branch) : null,
      branches: c.vendor.branches.map((b) => ({ id: b.id, label: branchLabel(b) })),
      provider: providerInfo(c.vendor),
      place: placeRef(c.vendor),
      practitioners: c.practitioners.map((p) => p.practitioner),
      note: item.clientFacingNotes,
      overlaps: overlapping.has(item.id),
      progress: blockProgress(trip.itinerary!.confirmedAt !== null, item.booking?.status ?? null),
      bookingStatus: viewer.kind === "staff" ? (item.booking?.status ?? "PENDING") : null,
    };
  });

  const { total, currency, mixedCurrencies } = itineraryTotal(items);

  return {
    id: trip.id,
    name: trip.name,
    startDate: toDateInputValue(trip.startDate),
    endDate: toDateInputValue(trip.endDate),
    travellers: trip.travellers,
    status: trip.status,
    editable,
    byAgency: trip.agencyId !== null,
    confirmedAt: trip.itinerary.confirmedAt?.toISOString() ?? null,
    aiAwaitingReview: aiItemsAwaitingReview(items, trip.itinerary.aiReviewedAt),
    total: agencyTraveller ? null : total.toString(),
    currency,
    mixedCurrencies,
    blockCount: blocks.length,
    days: groupBlocksByDay(trip.startDate, trip.endDate, blocks).map((d) => ({
      key: d.key,
      dayNumber: d.dayNumber,
      // Strip the server-only helper fields before they cross to the browser.
      blocks: d.blocks.map(({ startsAt: _s, moduleId: _m, ...block }) => block),
    })),
  };
}

const libraryComponentSelect = {
  id: true,
  name: true,
  clientFacingDescription: true,
  whatsIncluded: true,
  tags: true,
  clientDeliverable: true,
  price: true,
  currency: true,
  priceUnit: true,
  durationMinutes: true,
  catalogue: { select: { module: { select: { name: true } } } },
  vendor: placeVendor,
} satisfies Prisma.ComponentSelect;

/** AC9.1: only a provider checked in person can be added to a trip, so only its items are offered. */
const vettedVendor = () => ({ vettings: { some: currentVettingWhere(keralaDay(new Date())) } }) satisfies Prisma.VendorWhereInput;

const activeComponent = () =>
  ({
    status: "ACTIVE",
    vendor: { status: "ACTIVE", ...vettedVendor() },
  }) satisfies Prisma.ComponentWhereInput;

function toLibraryComponent(comp: Prisma.ComponentGetPayload<{ select: typeof libraryComponentSelect }>): LibraryComponent {
  return {
    id: comp.id,
    name: comp.name,
    description: comp.clientFacingDescription,
    whatsIncluded: comp.whatsIncluded,
    tags: comp.tags,
    deliverable: comp.clientDeliverable,
    price: comp.price.toString(),
    currency: comp.currency,
    priceUnitLabel: PRICE_UNIT_LABELS[comp.priceUnit],
    durationMinutes: comp.durationMinutes,
    moduleName: comp.catalogue.module.name,
    vendorName: vendorDisplayName(comp.vendor),
    provider: providerInfo(comp.vendor),
    place: placeRef(comp.vendor),
    branches: comp.vendor.branches.map((b): BranchOption => ({ id: b.id, label: branchLabel(b) })),
  };
}

/** Everything bookable: active components of active vendors, by module → catalogue. */
export async function loadLibrary(opts: { excludeKinds?: ComponentKind[] } = {}): Promise<Library> {
  const where = opts.excludeKinds?.length ? { ...activeComponent(), kind: { notIn: opts.excludeKinds } } : activeComponent();
  const modules = await prisma.module.findMany({
    where: { status: "ACTIVE" },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      catalogues: {
        where: { status: "ACTIVE" },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: {
          id: true,
          name: true,
          components: { where, orderBy: { name: "asc" }, select: libraryComponentSelect },
        },
      },
    },
  });

  return {
    modules: modules.map((m) => ({
      id: m.id,
      name: m.name,
      catalogues: m.catalogues
        .filter((c) => c.components.length > 0)
        .map((c) => ({ id: c.id, name: c.name, components: c.components.map(toLibraryComponent) })),
    })),
  };
}

const placeSelect = {
  ...placeVendor.select,
  highlights: true,
  // Public site only; asked for on 18 Nov so clients can read more before choosing.
  website: true,
  // Same rule as the library: what a client can add from the place page.
  components: {
    where: { status: "ACTIVE", catalogue: { status: "ACTIVE", module: { status: "ACTIVE" } } },
    orderBy: { name: "asc" },
    select: libraryComponentSelect,
  },
} satisfies Prisma.VendorSelect;

function toPlace(v: Prisma.VendorGetPayload<{ select: typeof placeSelect }>): Place {
  const experiences = v.components.map(toLibraryComponent);
  const modules = [...new Set([v.module?.name, ...experiences.map((e) => e.moduleName)])].filter(
    (m): m is string => Boolean(m),
  );
  const oneCurrency = new Set(experiences.map((e) => e.currency)).size === 1;
  const cheapest = experiences.reduce<LibraryComponent | null>(
    (min, e) => (!min || Number(e.price) < Number(min.price) ? e : min),
    null,
  );
  const named = mayNameVendor(v);
  return {
    slug: vendorPublicSlug(v),
    name: vendorDisplayName(v),
    module: modules[0] ?? null,
    modules,
    typeLabel: v.placeType,
    city: v.hqCity,
    description: named ? v.description : null,
    highlights: named ? v.highlights : [],
    accreditations: v.accreditations,
    languages: v.languages,
    yearEstablished: v.yearEstablished,
    website: named ? v.website : null,
    locations: v.branches.map(branchLabel),
    photos: v.photos.map(photoView),
    experiences,
    fromPrice:
      cheapest && oneCurrency
        ? { amount: cheapest.price, currency: cheapest.currency, unitLabel: cheapest.priceUnitLabel }
        : null,
  };
}

/** placeSelect, offering only what can be added today: a place stays visible, an unchecked one with nothing to add. */
const placeSelectToday = () => ({
  ...placeSelect,
  components: { ...placeSelect.components, where: { ...placeSelect.components.where, vendor: vettedVendor() } },
});

/** Every active partner place, by name. Places without experiences are included. */
export async function loadPlaces(): Promise<Place[]> {
  const vendors = await prisma.vendor.findMany({
    where: { status: "ACTIVE" },
    orderBy: { name: "asc" },
    select: placeSelectToday(),
  });
  return vendors.map(toPlace);
}

/**
 * One active place by its public slug; null when unknown or inactive. A masked
 * vendor is reachable only by its opaque slug, never by its real one.
 */
export async function loadPlace(publicSlug: string): Promise<Place | null> {
  const lookup = placeLookup(publicSlug);
  const vendor = await prisma.vendor.findFirst({ where: { ...lookup, status: "ACTIVE" }, select: placeSelectToday() });
  if (!vendor) return null;
  if ("slug" in lookup && !mayNameVendor(vendor)) return null;
  return toPlace(vendor);
}
