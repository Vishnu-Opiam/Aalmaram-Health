-- CreateEnum
CREATE TYPE "AgencyStatus" AS ENUM ('PROSPECT', 'ONBOARDING', 'ACTIVE', 'PAUSED', 'ENDED');

-- CreateEnum
CREATE TYPE "BrandingMode" AS ENUM ('OWN_BRAND', 'CO_BRANDED');

-- CreateEnum
CREATE TYPE "AgencyRole" AS ENUM ('OWNER', 'AGENT');

-- AlterEnum: rename in place so existing staff keep their role (Prisma's
-- generated rewrite would cast RELATIONSHIP_MANAGER to a missing value).
ALTER TYPE "StaffRole" RENAME VALUE 'RELATIONSHIP_MANAGER' TO 'CASE_MANAGER';
ALTER TYPE "StaffRole" ADD VALUE 'ASSISTANT';

-- AlterTable
ALTER TABLE "Client" ADD COLUMN     "agencyId" TEXT,
ADD COLUMN     "marketingOptIn" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "ownerChannel" "SalesChannel" NOT NULL DEFAULT 'DIRECT';

-- AlterTable
ALTER TABLE "Trip" ADD COLUMN     "agencyId" TEXT;

-- CreateTable
CREATE TABLE "Agency" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "tradingName" TEXT,
    "slug" TEXT NOT NULL,
    "abtaNumber" TEXT,
    "website" TEXT,
    "country" TEXT NOT NULL DEFAULT 'GB',
    "status" "AgencyStatus" NOT NULL DEFAULT 'ONBOARDING',
    "brandingMode" "BrandingMode" NOT NULL DEFAULT 'CO_BRANDED',
    "logoKey" TEXT,
    "brandColour" TEXT,
    "clientFacingName" TEXT NOT NULL,
    "replyToEmail" TEXT,
    "enquiryId" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Agency_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AgencyUser" (
    "id" TEXT NOT NULL,
    "agencyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT,
    "passwordSetAt" TIMESTAMP(3),
    "role" "AgencyRole" NOT NULL DEFAULT 'AGENT',
    "status" "RecordStatus" NOT NULL DEFAULT 'ACTIVE',
    "inviteTokenHash" TEXT,
    "inviteExpiresAt" TIMESTAMP(3),
    "invitedById" TEXT,
    "lastLoginAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AgencyUser_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AgencyAgreement" (
    "id" TEXT NOT NULL,
    "agencyId" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "acceptedByAgencyUserId" TEXT NOT NULL,
    "acceptedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "documentKey" TEXT,

    CONSTRAINT "AgencyAgreement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Agency_slug_key" ON "Agency"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Agency_enquiryId_key" ON "Agency"("enquiryId");

-- CreateIndex
CREATE INDEX "Agency_status_idx" ON "Agency"("status");

-- CreateIndex
CREATE UNIQUE INDEX "AgencyUser_email_key" ON "AgencyUser"("email");

-- CreateIndex
CREATE UNIQUE INDEX "AgencyUser_inviteTokenHash_key" ON "AgencyUser"("inviteTokenHash");

-- CreateIndex
CREATE INDEX "AgencyUser_agencyId_status_idx" ON "AgencyUser"("agencyId", "status");

-- CreateIndex
CREATE INDEX "AgencyUser_invitedById_idx" ON "AgencyUser"("invitedById");

-- CreateIndex
CREATE INDEX "AgencyAgreement_acceptedByAgencyUserId_idx" ON "AgencyAgreement"("acceptedByAgencyUserId");

-- CreateIndex
CREATE UNIQUE INDEX "AgencyAgreement_agencyId_version_key" ON "AgencyAgreement"("agencyId", "version");

-- CreateIndex
CREATE INDEX "Client_agencyId_status_idx" ON "Client"("agencyId", "status");

-- CreateIndex
CREATE INDEX "Trip_agencyId_status_idx" ON "Trip"("agencyId", "status");

-- AddForeignKey
ALTER TABLE "Client" ADD CONSTRAINT "Client_agencyId_fkey" FOREIGN KEY ("agencyId") REFERENCES "Agency"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Trip" ADD CONSTRAINT "Trip_agencyId_fkey" FOREIGN KEY ("agencyId") REFERENCES "Agency"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Agency" ADD CONSTRAINT "Agency_enquiryId_fkey" FOREIGN KEY ("enquiryId") REFERENCES "AgencyEnquiry"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgencyUser" ADD CONSTRAINT "AgencyUser_agencyId_fkey" FOREIGN KEY ("agencyId") REFERENCES "Agency"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgencyUser" ADD CONSTRAINT "AgencyUser_invitedById_fkey" FOREIGN KEY ("invitedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgencyAgreement" ADD CONSTRAINT "AgencyAgreement_agencyId_fkey" FOREIGN KEY ("agencyId") REFERENCES "Agency"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgencyAgreement" ADD CONSTRAINT "AgencyAgreement_acceptedByAgencyUserId_fkey" FOREIGN KEY ("acceptedByAgencyUserId") REFERENCES "AgencyUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FeeSchedule" ADD CONSTRAINT "FeeSchedule_agencyId_fkey" FOREIGN KEY ("agencyId") REFERENCES "Agency"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Channel protection (AC3.7): an agency client always names its agency, a
-- direct client never does, and agency clients never opt in to our marketing.
ALTER TABLE "Client" ADD CONSTRAINT "Client_channel_agency_check"
  CHECK (("ownerChannel" = 'AGENCY') = ("agencyId" IS NOT NULL));
ALTER TABLE "Client" ADD CONSTRAINT "Client_agency_no_marketing_check"
  CHECK (NOT ("ownerChannel" = 'AGENCY' AND "marketingOptIn"));

-- Brand colours are #RRGGBB or absent.
ALTER TABLE "Agency" ADD CONSTRAINT "Agency_brand_colour_check"
  CHECK ("brandColour" IS NULL OR "brandColour" ~ '^#[0-9A-Fa-f]{6}$');
