-- CreateEnum
CREATE TYPE "ItemSource" AS ENUM ('PACKAGE', 'CATALOGUE');

-- CreateEnum
CREATE TYPE "Sex" AS ENUM ('MALE', 'FEMALE');

-- CreateEnum
CREATE TYPE "ProposalStatus" AS ENUM ('SENT', 'CONFIRMED', 'APPROVED', 'WITHDRAWN');

-- AlterEnum
ALTER TYPE "AddedBy" ADD VALUE 'AGENCY';

-- AlterTable
ALTER TABLE "Client" ADD COLUMN     "ageBand" TEXT,
ADD COLUMN     "sex" "Sex";

-- AlterTable
ALTER TABLE "ItineraryItem" ADD COLUMN     "source" "ItemSource" NOT NULL DEFAULT 'CATALOGUE';

-- AlterTable
ALTER TABLE "Trip" ADD COLUMN     "arrivalTime" TEXT,
ADD COLUMN     "departureTime" TEXT,
ADD COLUMN     "healthStartDate" DATE,
ADD COLUMN     "packageVariants" "PackageVariant"[] DEFAULT ARRAY[]::"PackageVariant"[],
ADD COLUMN     "stayNotes" TEXT;

-- CreateTable
CREATE TABLE "AgencySupplierLine" (
    "id" TEXT NOT NULL,
    "tripId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "time" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "costGbp" DECIMAL(10,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AgencySupplierLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TripQuote" (
    "id" TEXT NOT NULL,
    "tripId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "travellers" INTEGER NOT NULL,
    "variants" "PackageVariant"[],
    "partnerCostGbp" DECIMAL(10,2) NOT NULL,
    "feeGbp" DECIMAL(10,2) NOT NULL,
    "addOnsCostGbp" DECIMAL(10,2) NOT NULL,
    "supplierCostGbp" DECIMAL(10,2) NOT NULL,
    "totalCostGbp" DECIMAL(10,2) NOT NULL,
    "sellPriceGbp" DECIMAL(10,2),
    "inrPerGbp" DECIMAL(12,4),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "supersededAt" TIMESTAMP(3),

    CONSTRAINT "TripQuote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AgencyPrice" (
    "id" TEXT NOT NULL,
    "tripId" TEXT NOT NULL,
    "agencyId" TEXT NOT NULL,
    "sellPriceGbp" DECIMAL(10,2) NOT NULL,
    "showOnProposal" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AgencyPrice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Proposal" (
    "id" TEXT NOT NULL,
    "tripId" TEXT NOT NULL,
    "quoteId" TEXT NOT NULL,
    "status" "ProposalStatus" NOT NULL DEFAULT 'SENT',
    "shareTokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "viewedAt" TIMESTAMP(3),
    "clientConfirmedAt" TIMESTAMP(3),
    "termsVersion" TEXT,
    "approvedAt" TIMESTAMP(3),
    "approvedByAgencyUserId" TEXT,
    "approvedByUserId" TEXT,

    CONSTRAINT "Proposal_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AgencySupplierLine_tripId_day_idx" ON "AgencySupplierLine"("tripId", "day");

-- CreateIndex
CREATE UNIQUE INDEX "TripQuote_tripId_version_key" ON "TripQuote"("tripId", "version");

-- CreateIndex
CREATE UNIQUE INDEX "AgencyPrice_tripId_key" ON "AgencyPrice"("tripId");

-- CreateIndex
CREATE INDEX "AgencyPrice_agencyId_idx" ON "AgencyPrice"("agencyId");

-- CreateIndex
CREATE UNIQUE INDEX "Proposal_shareTokenHash_key" ON "Proposal"("shareTokenHash");

-- CreateIndex
CREATE INDEX "Proposal_tripId_status_idx" ON "Proposal"("tripId", "status");

-- AddForeignKey
ALTER TABLE "AgencySupplierLine" ADD CONSTRAINT "AgencySupplierLine_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TripQuote" ADD CONSTRAINT "TripQuote_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgencyPrice" ADD CONSTRAINT "AgencyPrice_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgencyPrice" ADD CONSTRAINT "AgencyPrice_agencyId_fkey" FOREIGN KEY ("agencyId") REFERENCES "Agency"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Proposal" ADD CONSTRAINT "Proposal_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Proposal" ADD CONSTRAINT "Proposal_quoteId_fkey" FOREIGN KEY ("quoteId") REFERENCES "TripQuote"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Money is never negative, and times are "HH:MM" (hand-written).
ALTER TABLE "AgencySupplierLine" ADD CONSTRAINT "AgencySupplierLine_cost_check" CHECK ("costGbp" >= 0);
ALTER TABLE "AgencySupplierLine" ADD CONSTRAINT "AgencySupplierLine_time_check" CHECK ("time" IS NULL OR "time" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');
ALTER TABLE "AgencyPrice" ADD CONSTRAINT "AgencyPrice_sell_check" CHECK ("sellPriceGbp" >= 0);
ALTER TABLE "Trip" ADD CONSTRAINT "Trip_flight_times_check" CHECK (
  ("arrivalTime" IS NULL OR "arrivalTime" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$') AND
  ("departureTime" IS NULL OR "departureTime" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$')
);
