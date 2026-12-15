-- CreateEnum
CREATE TYPE "StandardKey" AS ENUM ('PARTNER_ONBOARDING', 'PROVIDER_VETTING', 'CLIENT_JOURNEY', 'SERIOUS_FINDINGS', 'DATA_HANDLING', 'COMPLAINTS');

-- CreateEnum
CREATE TYPE "ComplaintSource" AS ENUM ('TRAVELLER', 'AGENCY', 'VENDOR', 'OTHER');

-- CreateEnum
CREATE TYPE "ComplaintStatus" AS ENUM ('OPEN', 'RESPONDED', 'CLOSED');

-- CreateTable
CREATE TABLE "VendorVetting" (
    "id" TEXT NOT NULL,
    "vendorId" TEXT NOT NULL,
    "visitedInPersonAt" DATE NOT NULL,
    "visitedBy" TEXT NOT NULL,
    "licenceChecked" BOOLEAN NOT NULL,
    "licenceReference" TEXT,
    "insuranceSeen" BOOLEAN NOT NULL,
    "notes" TEXT,
    "nextReviewDue" DATE NOT NULL,
    "recordedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VendorVetting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StandardSummary" (
    "id" TEXT NOT NULL,
    "key" "StandardKey" NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3),
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StandardSummary_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SeriousFindingCheck" (
    "id" TEXT NOT NULL,
    "tripId" TEXT NOT NULL,
    "referralLetterGiven" BOOLEAN NOT NULL DEFAULT false,
    "agencyInformed" BOOLEAN NOT NULL DEFAULT false,
    "openedById" TEXT NOT NULL,
    "openedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SeriousFindingCheck_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Complaint" (
    "id" TEXT NOT NULL,
    "tripId" TEXT NOT NULL,
    "raisedBy" "ComplaintSource" NOT NULL,
    "summary" TEXT NOT NULL,
    "status" "ComplaintStatus" NOT NULL DEFAULT 'OPEN',
    "ownerId" TEXT NOT NULL,
    "responseDueOn" DATE NOT NULL,
    "response" TEXT,
    "respondedAt" TIMESTAMP(3),
    "closedAt" TIMESTAMP(3),
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Complaint_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "VendorVetting_vendorId_nextReviewDue_idx" ON "VendorVetting"("vendorId", "nextReviewDue");

-- CreateIndex
CREATE UNIQUE INDEX "StandardSummary_key_key" ON "StandardSummary"("key");

-- CreateIndex
CREATE UNIQUE INDEX "SeriousFindingCheck_tripId_key" ON "SeriousFindingCheck"("tripId");

-- CreateIndex
CREATE INDEX "Complaint_tripId_idx" ON "Complaint"("tripId");

-- CreateIndex
CREATE INDEX "Complaint_status_responseDueOn_idx" ON "Complaint"("status", "responseDueOn");

-- AddForeignKey
ALTER TABLE "VendorVetting" ADD CONSTRAINT "VendorVetting_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "Vendor"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SeriousFindingCheck" ADD CONSTRAINT "SeriousFindingCheck_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Complaint" ADD CONSTRAINT "Complaint_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Complaint" ADD CONSTRAINT "Complaint_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Rules the database keeps even if a code path forgets them (AC9).
ALTER TABLE "VendorVetting" ADD CONSTRAINT "VendorVetting_review_after_visit" CHECK ("nextReviewDue" > "visitedInPersonAt");
ALTER TABLE "StandardSummary" ADD CONSTRAINT "StandardSummary_published_has_text" CHECK ("publishedAt" IS NULL OR (length(trim("title")) > 0 AND length(trim("summary")) > 0 AND length(trim("version")) > 0));
ALTER TABLE "Complaint" ADD CONSTRAINT "Complaint_response_after_open" CHECK (("status" = 'OPEN') = ("response" IS NULL) AND ("response" IS NULL) = ("respondedAt" IS NULL));
ALTER TABLE "Complaint" ADD CONSTRAINT "Complaint_closed_pair" CHECK (("status" = 'CLOSED') = ("closedAt" IS NOT NULL));
