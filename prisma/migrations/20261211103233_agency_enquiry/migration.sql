-- CreateEnum
CREATE TYPE "AgencyEnquiryStatus" AS ENUM ('NEW', 'CONTACTED', 'QUALIFIED', 'DECLINED', 'CONVERTED');

-- CreateTable
CREATE TABLE "AgencyEnquiry" (
    "id" TEXT NOT NULL,
    "agencyName" TEXT NOT NULL,
    "contactName" TEXT NOT NULL,
    "role" TEXT,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "website" TEXT,
    "abtaNumber" TEXT,
    "clientVolume" TEXT NOT NULL,
    "message" TEXT,
    "consentAt" TIMESTAMP(3) NOT NULL,
    "status" "AgencyEnquiryStatus" NOT NULL DEFAULT 'NEW',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AgencyEnquiry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AgencyEnquiry_status_createdAt_idx" ON "AgencyEnquiry"("status", "createdAt");

-- CreateIndex
CREATE INDEX "AgencyEnquiry_email_idx" ON "AgencyEnquiry"("email");
