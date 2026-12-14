-- CreateEnum
CREATE TYPE "BookingEventType" AS ENUM ('CREATED', 'DRAFTED', 'SENT', 'VENDOR_REPLIED', 'CONFIRMED', 'DECLINED', 'CHANGED', 'CANCELLED', 'NOTE', 'OVERDUE');

-- CreateEnum
CREATE TYPE "TripEventType" AS ENUM ('CASE_MANAGER_ASSIGNED', 'BOOKING_STARTED', 'ITEM_CONFIRMED', 'ITEM_REPLACING', 'TRIP_READY', 'QUESTIONNAIRE_COMPLETE', 'ARRIVED', 'HEALTH_DAY_DONE', 'CONSULTATION_DONE', 'DEPARTED');

-- CreateEnum
CREATE TYPE "TaskKind" AS ENUM ('FOLLOW_UP_BOOKING', 'REPLACE_ITEM', 'OTHER');

-- CreateEnum
CREATE TYPE "FilePurpose" AS ENUM ('AGENCY_LOGO', 'TRAVEL_DOCUMENT', 'VENDOR_CONFIRMATION', 'INVOICE_PDF');

-- DropIndex
DROP INDEX "Booking_status_idx";

-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "bookedByUserId" TEXT,
ADD COLUMN     "cancellationTermsSnapshot" JSONB,
ADD COLUMN     "dueBy" TIMESTAMP(3),
ADD COLUMN     "overdueFlaggedAt" TIMESTAMP(3),
ADD COLUMN     "requestBody" TEXT,
ADD COLUMN     "requestSubject" TEXT,
ADD COLUMN     "sentAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Trip" ADD COLUMN     "caseManagerId" TEXT,
ADD COLUMN     "questionnaireCompletedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Vendor" ADD COLUMN     "bookingEmail" TEXT,
ADD COLUMN     "cancellationTerms" TEXT;

-- CreateTable
CREATE TABLE "BookingEvent" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "type" "BookingEventType" NOT NULL,
    "actorUserId" TEXT,
    "note" TEXT,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BookingEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TripEvent" (
    "id" TEXT NOT NULL,
    "tripId" TEXT NOT NULL,
    "type" "TripEventType" NOT NULL,
    "title" TEXT NOT NULL,
    "visibleToAgency" BOOLEAN NOT NULL DEFAULT true,
    "visibleToTraveller" BOOLEAN NOT NULL DEFAULT false,
    "actorUserId" TEXT,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TripEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Task" (
    "id" TEXT NOT NULL,
    "tripId" TEXT,
    "bookingId" TEXT,
    "assigneeId" TEXT,
    "kind" "TaskKind" NOT NULL,
    "dueAt" TIMESTAMP(3) NOT NULL,
    "doneAt" TIMESTAMP(3),
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Task_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StoredFile" (
    "id" TEXT NOT NULL,
    "ownerType" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "purpose" "FilePurpose" NOT NULL,
    "uploadedByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StoredFile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_TripAssistants" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_TripAssistants_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "BookingEvent_bookingId_at_idx" ON "BookingEvent"("bookingId", "at");

-- CreateIndex
CREATE INDEX "TripEvent_tripId_at_idx" ON "TripEvent"("tripId", "at");

-- CreateIndex
CREATE INDEX "Task_assigneeId_doneAt_idx" ON "Task"("assigneeId", "doneAt");

-- CreateIndex
CREATE INDEX "Task_tripId_idx" ON "Task"("tripId");

-- CreateIndex
CREATE INDEX "Task_bookingId_idx" ON "Task"("bookingId");

-- CreateIndex
CREATE UNIQUE INDEX "StoredFile_key_key" ON "StoredFile"("key");

-- CreateIndex
CREATE INDEX "StoredFile_ownerType_ownerId_idx" ON "StoredFile"("ownerType", "ownerId");

-- CreateIndex
CREATE INDEX "_TripAssistants_B_index" ON "_TripAssistants"("B");

-- CreateIndex
CREATE INDEX "Booking_status_dueBy_idx" ON "Booking"("status", "dueBy");

-- CreateIndex
CREATE INDEX "Trip_caseManagerId_status_idx" ON "Trip"("caseManagerId", "status");

-- AddForeignKey
ALTER TABLE "Trip" ADD CONSTRAINT "Trip_caseManagerId_fkey" FOREIGN KEY ("caseManagerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingEvent" ADD CONSTRAINT "BookingEvent_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TripEvent" ADD CONSTRAINT "TripEvent_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_assigneeId_fkey" FOREIGN KEY ("assigneeId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_TripAssistants" ADD CONSTRAINT "_TripAssistants_A_fkey" FOREIGN KEY ("A") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_TripAssistants" ADD CONSTRAINT "_TripAssistants_B_fkey" FOREIGN KEY ("B") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Hand-added checks.
ALTER TABLE "StoredFile" ADD CONSTRAINT "StoredFile_size_positive" CHECK ("size" > 0 AND "size" <= 10485760);
ALTER TABLE "TripEvent" ADD CONSTRAINT "TripEvent_title_length" CHECK (char_length("title") BETWEEN 1 AND 200);
ALTER TABLE "BookingEvent" ADD CONSTRAINT "BookingEvent_note_length" CHECK ("note" IS NULL OR char_length("note") <= 1000);
