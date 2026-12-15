-- CreateEnum
CREATE TYPE "IncidentKind" AS ENUM ('LATE_TRANSFER', 'ROOM_CHANGE', 'ITEM_RESCHEDULED', 'ITEM_MISSED', 'VENDOR_ISSUE', 'LOST_PROPERTY', 'TRAVEL_DISRUPTION', 'REFERRED_TO_MEDIVISION', 'OTHER_LOGISTICS');

-- CreateEnum
CREATE TYPE "IncidentResolution" AS ENUM ('RESOLVED', 'REPLACED', 'REFUNDED', 'NO_ACTION_NEEDED', 'REFERRED');

-- AlterEnum
ALTER TYPE "FilePurpose" ADD VALUE 'FEEDBACK_PHOTO';

-- AlterEnum
ALTER TYPE "TaskKind" ADD VALUE 'PLAN_NEXT_TRIP';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "TripEventType" ADD VALUE 'TRIP_STARTED';
ALTER TYPE "TripEventType" ADD VALUE 'TRIP_COMPLETED';
ALTER TYPE "TripEventType" ADD VALUE 'INCIDENT_LOGGED';
ALTER TYPE "TripEventType" ADD VALUE 'INCIDENT_RESOLVED';

-- CreateTable
CREATE TABLE "Incident" (
    "id" TEXT NOT NULL,
    "tripId" TEXT NOT NULL,
    "kind" "IncidentKind" NOT NULL,
    "occurredOn" DATE NOT NULL,
    "note" TEXT,
    "resolution" "IncidentResolution",
    "resolvedAt" TIMESTAMP(3),
    "loggedById" TEXT NOT NULL,
    "resolvedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Incident_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TripFeedback" (
    "id" TEXT NOT NULL,
    "tripId" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "comment" TEXT,
    "gpResponse" TEXT,
    "consentVersion" TEXT,
    "quoteConsentAt" TIMESTAMP(3),
    "photoConsentAt" TIMESTAMP(3),
    "gpConsentAt" TIMESTAMP(3),
    "approvedAt" TIMESTAMP(3),
    "approvedById" TEXT,
    "attribution" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TripFeedback_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Incident_tripId_occurredOn_idx" ON "Incident"("tripId", "occurredOn");

-- CreateIndex
CREATE UNIQUE INDEX "TripFeedback_tripId_key" ON "TripFeedback"("tripId");

-- CreateIndex
CREATE INDEX "TripFeedback_approvedAt_idx" ON "TripFeedback"("approvedAt");

-- AddForeignKey
ALTER TABLE "Incident" ADD CONSTRAINT "Incident_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TripFeedback" ADD CONSTRAINT "TripFeedback_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Rules the database keeps even if a code path forgets them (AC8.3, AC8.5).
ALTER TABLE "Incident" ADD CONSTRAINT "Incident_referral_has_no_note" CHECK ("kind" <> 'REFERRED_TO_MEDIVISION' OR "note" IS NULL);
ALTER TABLE "Incident" ADD CONSTRAINT "Incident_resolution_pair" CHECK (("resolution" IS NULL) = ("resolvedAt" IS NULL));
ALTER TABLE "TripFeedback" ADD CONSTRAINT "TripFeedback_score_range" CHECK ("score" BETWEEN 1 AND 5);
ALTER TABLE "TripFeedback" ADD CONSTRAINT "TripFeedback_consent_versioned" CHECK (("quoteConsentAt" IS NULL AND "photoConsentAt" IS NULL AND "gpConsentAt" IS NULL) OR "consentVersion" IS NOT NULL);
ALTER TABLE "TripFeedback" ADD CONSTRAINT "TripFeedback_approval_needs_consent" CHECK ("approvedAt" IS NULL OR ("quoteConsentAt" IS NOT NULL AND "comment" IS NOT NULL AND "attribution" IS NOT NULL));
