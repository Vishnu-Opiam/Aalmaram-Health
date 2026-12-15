import { Prisma } from "@prisma/client";
import { prisma, vetted } from "./helpers";
import { seedPackage } from "../../prisma/seed-package";
import * as agencies from "@/lib/services/agencies";
import * as trips from "@/lib/services/agency-trips";
import * as blocks from "@/lib/services/itinerary-blocks";
import type { CurrentAgencyUser } from "@/lib/auth/guards";

/**
 * An approved agency trip for booking and billing tests. Import it after the
 * test file's vi.mock calls (dynamic import) so the mocks apply. `signIn`
 * and `lastInvite` come from the test's own session and mail mocks.
 */
export function agencyTripFixture(deps: {
  signIn: (agencyUserId: string) => Promise<CurrentAgencyUser>;
  lastInvite: () => string;
}) {
  const tokenOf = (link: string) => link.split("/").pop()!;
  const signIn = deps.signIn;

  async function activeAgency(
    name: string,
    email: string,
    staff: { id: string; name: string },
  ) {
    const agency = await agencies.createAgency(
      {
        name,
        tradingName: null,
        clientFacingName: `${name} Holidays`,
        abtaNumber: null,
        website: null,
        country: "GB",
        replyToEmail: null,
        notes: null,
      },
      staff,
    );
    await agencies.inviteAgencyUser(
      { agencyId: agency.id, name: `${name} owner`, email, role: "OWNER" },
      { kind: "staff", user: staff },
    );
    const owner = await agencies.acceptInvite(
      tokenOf(deps.lastInvite()),
      "a-long-password-1",
    );
    await agencies.acceptAgreement(await signIn(owner.id));
    return { agency, user: await signIn(owner.id) };
  }

  /** An agency trip, approved and waiting for payment: 4 health-day items, one walk, one own supplier line. */
  async function approvedTrip(staff: { id: string; name: string }) {
    await prisma.vendor.create({
      data: { ...vetted(),
        name: "MediVision (demo)",
        slug: "medivision-demo",
        hqCity: "Kochi",
        bookingEmail: "bookings@medivision.test",
        cancellationTerms: "Free to cancel up to 48 hours before.",
        branches: { create: { name: "Centre (demo)", city: "Kochi" } },
      },
    });
    await seedPackage(prisma);
    const culture = await prisma.module.create({
      data: { name: "Heritage & Culture", sortOrder: 1 },
    });
    const catalogue = await prisma.catalogue.create({
      data: { moduleId: culture.id, name: "Walking Tours" },
    });
    const guide = await prisma.vendor.create({
      data: { ...vetted(),
        name: "Fort Walks (demo)",
        slug: "fort-walks-demo",
        hqCity: "Kochi",
        listingConsentAt: new Date(),
      },
    });
    const walk = await prisma.component.create({
      data: {
        vendorId: guide.id,
        catalogueId: catalogue.id,
        name: "Fort Kochi heritage walk",
        price: new Prisma.Decimal("24"),
        currency: "GBP",
        durationMinutes: 120,
        clientFacingDescription: "A morning walk.",
      },
    });

    const a = await activeAgency("Harbour (demo)", "owner@harbour.test", staff);
    const client = await trips.createAgencyTraveller(
      {
        name: "Rhea Moss (demo)",
        email: "rhea@example.test",
        phone: null,
        country: "GB",
        sex: "FEMALE",
        ageBand: "50–59",
      },
      a.user,
    );
    const trip = await trips.createAgencyTrip(
      {
        clientId: client.id,
        name: "Kerala week (demo)",
        startDate: "2027-03-01",
        endDate: "2027-03-08",
        travellers: 1,
        arrivalTime: "06:00",
        departureTime: null,
        interests: [],
        stayNotes: null,
      },
      a.user,
    );
    await trips.placeHealthDays(trip.id, null, {
      kind: "agency",
      user: a.user,
    });
    await blocks.addBlock({
      tripId: trip.id,
      scope: { kind: "agency", agencyId: a.agency.id },
      componentId: walk.id,
      branchId: null,
      day: "2027-03-06",
      time: "09:00",
      addedBy: "AGENCY",
    });
    await trips.addSupplierLine(
      trip.id,
      {
        day: "2027-03-01",
        time: null,
        name: "Stay (demo)",
        description: null,
        costGbp: 400,
      },
      a.user,
    );
    await trips.setAgencyPrice(
      trip.id,
      { sellPriceGbp: 2999, showOnProposal: true },
      a.user,
    );
    const shared = await trips.shareProposal(trip.id, {
      kind: "agency",
      user: a.user,
    });
    await trips.confirmProposal(tokenOf(shared.link));
    a.user = await signIn(a.user.id);
    await trips.approveProposal(shared.proposalId, {
      kind: "agency",
      user: a.user,
    });
    return { a, trip, guide };
  }

  return { activeAgency, approvedTrip, tokenOf };
}
