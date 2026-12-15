-- CreateEnum
CREATE TYPE "ComponentKind" AS ENUM ('EXPERIENCE', 'STAY', 'TRANSFER', 'WELLNESS', 'CONSULTATION', 'HEALTH_CHECK');

-- CreateEnum
CREATE TYPE "ConsultationSpecialty" AS ENUM ('HEART', 'JOINTS', 'DENTAL', 'EYES');

-- CreateEnum
CREATE TYPE "PackageStatus" AS ENUM ('DRAFT', 'ACTIVE', 'RETIRED');

-- CreateEnum
CREATE TYPE "TestTier" AS ENUM ('ESSENTIAL', 'BY_AGE_SEX_HISTORY', 'SUPPORTING');

-- CreateEnum
CREATE TYPE "TestArea" AS ENUM ('MEASURE', 'BLOOD', 'URINE_GUT', 'HEART', 'LUNGS', 'SENSES', 'SCANS');

-- CreateEnum
CREATE TYPE "TestPlace" AS ENUM ('HOTEL_COLLECTION', 'CENTRE_QUICK', 'CENTRE_SCAN', 'CENTRE_SECOND_DAY');

-- CreateEnum
CREATE TYPE "RuleSex" AS ENUM ('ANY', 'MALE', 'FEMALE');

-- CreateEnum
CREATE TYPE "PriceStatus" AS ENUM ('ASSUMED', 'CONFIRMED');

-- CreateEnum
CREATE TYPE "PackageVariant" AS ENUM ('CORE', 'MALE', 'FEMALE');

-- CreateEnum
CREATE TYPE "SalesChannel" AS ENUM ('DIRECT', 'AGENCY');

-- AlterTable
ALTER TABLE "Component" ADD COLUMN     "kind" "ComponentKind" NOT NULL DEFAULT 'EXPERIENCE',
ADD COLUMN     "specialty" "ConsultationSpecialty";

-- AlterTable
ALTER TABLE "TripRequirements" ADD COLUMN     "interests" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "Vendor" ADD COLUMN     "listingConsentAt" TIMESTAMP(3),
ADD COLUMN     "publicName" TEXT;

-- CreateTable
CREATE TABLE "HealthCheckPackage" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "status" "PackageStatus" NOT NULL DEFAULT 'DRAFT',
    "clinicalPartnerVendorId" TEXT,
    "healthDays" INTEGER NOT NULL DEFAULT 3,
    "summary" TEXT NOT NULL,
    "approvedByClinicalPartnerAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HealthCheckPackage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PackageTest" (
    "id" TEXT NOT NULL,
    "packageId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "plainName" TEXT NOT NULL,
    "whatItTellsYou" TEXT NOT NULL,
    "tier" "TestTier" NOT NULL,
    "area" "TestArea" NOT NULL,
    "place" "TestPlace" NOT NULL,
    "typicalMinutes" INTEGER,
    "preparation" TEXT,
    "needsFasting" BOOLEAN NOT NULL DEFAULT false,
    "doctorAdvisedOnly" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PackageTest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PackageTestRule" (
    "id" TEXT NOT NULL,
    "testId" TEXT NOT NULL,
    "sex" "RuleSex" NOT NULL DEFAULT 'ANY',
    "minAge" INTEGER,
    "maxAge" INTEGER,
    "historyFlag" TEXT,
    "note" TEXT,

    CONSTRAINT "PackageTestRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PackageTestPrice" (
    "id" TEXT NOT NULL,
    "testId" TEXT NOT NULL,
    "ukPrivatePriceGbp" DECIMAL(10,2),
    "ukSourceName" TEXT,
    "ukSourceUrl" TEXT,
    "partnerPriceInr" DECIMAL(10,2),
    "partnerPriceListedAt" DATE,
    "partnerSourceUrl" TEXT,
    "inComparison" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "PackageTestPrice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PackagePrice" (
    "id" TEXT NOT NULL,
    "packageId" TEXT NOT NULL,
    "variant" "PackageVariant" NOT NULL,
    "partnerCostGbp" DECIMAL(10,2) NOT NULL,
    "status" "PriceStatus" NOT NULL DEFAULT 'ASSUMED',
    "effectiveFrom" TIMESTAMP(3) NOT NULL,
    "note" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PackagePrice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FeeSchedule" (
    "id" TEXT NOT NULL,
    "channel" "SalesChannel" NOT NULL,
    "amountGbp" DECIMAL(10,2) NOT NULL,
    "status" "PriceStatus" NOT NULL DEFAULT 'ASSUMED',
    "effectiveFrom" TIMESTAMP(3) NOT NULL,
    "agencyId" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FeeSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HealthDayTemplate" (
    "id" TEXT NOT NULL,
    "packageId" TEXT NOT NULL,
    "dayNumber" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "items" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HealthDayTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WeekTemplate" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "totalDays" INTEGER NOT NULL,
    "healthStartDay" INTEGER NOT NULL,
    "description" TEXT NOT NULL,
    "days" JSONB NOT NULL,
    "status" "RecordStatus" NOT NULL DEFAULT 'ACTIVE',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WeekTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FxRate" (
    "id" TEXT NOT NULL,
    "base" TEXT NOT NULL DEFAULT 'GBP',
    "quote" TEXT NOT NULL,
    "rate" DECIMAL(12,4) NOT NULL,
    "source" TEXT NOT NULL,
    "takenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FxRate_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "HealthCheckPackage_code_key" ON "HealthCheckPackage"("code");

-- CreateIndex
CREATE INDEX "HealthCheckPackage_clinicalPartnerVendorId_idx" ON "HealthCheckPackage"("clinicalPartnerVendorId");

-- CreateIndex
CREATE INDEX "PackageTest_packageId_sortOrder_idx" ON "PackageTest"("packageId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "PackageTest_packageId_name_key" ON "PackageTest"("packageId", "name");

-- CreateIndex
CREATE INDEX "PackageTestRule_testId_idx" ON "PackageTestRule"("testId");

-- CreateIndex
CREATE UNIQUE INDEX "PackageTestPrice_testId_key" ON "PackageTestPrice"("testId");

-- CreateIndex
CREATE INDEX "PackagePrice_packageId_variant_effectiveFrom_idx" ON "PackagePrice"("packageId", "variant", "effectiveFrom");

-- CreateIndex
CREATE INDEX "FeeSchedule_channel_effectiveFrom_idx" ON "FeeSchedule"("channel", "effectiveFrom");

-- CreateIndex
CREATE INDEX "FeeSchedule_agencyId_idx" ON "FeeSchedule"("agencyId");

-- CreateIndex
CREATE UNIQUE INDEX "HealthDayTemplate_packageId_dayNumber_key" ON "HealthDayTemplate"("packageId", "dayNumber");

-- CreateIndex
CREATE UNIQUE INDEX "WeekTemplate_name_key" ON "WeekTemplate"("name");

-- CreateIndex
CREATE INDEX "WeekTemplate_status_sortOrder_idx" ON "WeekTemplate"("status", "sortOrder");

-- CreateIndex
CREATE INDEX "FxRate_quote_takenAt_idx" ON "FxRate"("quote", "takenAt");

-- CreateIndex
CREATE INDEX "Component_kind_idx" ON "Component"("kind");

-- AddForeignKey
ALTER TABLE "HealthCheckPackage" ADD CONSTRAINT "HealthCheckPackage_clinicalPartnerVendorId_fkey" FOREIGN KEY ("clinicalPartnerVendorId") REFERENCES "Vendor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PackageTest" ADD CONSTRAINT "PackageTest_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "HealthCheckPackage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PackageTestRule" ADD CONSTRAINT "PackageTestRule_testId_fkey" FOREIGN KEY ("testId") REFERENCES "PackageTest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PackageTestPrice" ADD CONSTRAINT "PackageTestPrice_testId_fkey" FOREIGN KEY ("testId") REFERENCES "PackageTest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PackagePrice" ADD CONSTRAINT "PackagePrice_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "HealthCheckPackage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HealthDayTemplate" ADD CONSTRAINT "HealthDayTemplate_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "HealthCheckPackage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Data: existing components get a kind from their module (all demo rows; real
-- partners carry no components). Health components become consultations:
-- nothing in a trip may be a procedure, and AC2.6's review deactivates the rest.
UPDATE "Component" c SET "kind" = 'WELLNESS'
FROM "Catalogue" cat JOIN "Module" m ON m."id" = cat."moduleId"
WHERE c."catalogueId" = cat."id" AND m."name" = 'Wellness & Spa';

UPDATE "Component" c SET "kind" = 'CONSULTATION'
FROM "Catalogue" cat JOIN "Module" m ON m."id" = cat."moduleId"
WHERE c."catalogueId" = cat."id" AND m."name" = 'Health & Medical';
