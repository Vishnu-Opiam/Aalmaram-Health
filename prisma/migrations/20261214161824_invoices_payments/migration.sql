-- CreateEnum
CREATE TYPE "InvoiceKind" AS ENUM ('INVOICE', 'CREDIT_NOTE');

-- CreateEnum
CREATE TYPE "InvoiceStatus" AS ENUM ('ISSUED', 'PART_PAID', 'PAID', 'VOID', 'CREDITED');

-- CreateEnum
CREATE TYPE "BillTo" AS ENUM ('AGENCY', 'CLIENT');

-- CreateEnum
CREATE TYPE "InvoiceLineKind" AS ENUM ('PACKAGE_PARTNER_COST', 'ADDON_VENDOR_COST', 'FEE', 'ADJUSTMENT');

-- CreateEnum
CREATE TYPE "PaymentScheduleKind" AS ENUM ('DEPOSIT', 'BALANCE');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('BANK_TRANSFER', 'CARD', 'OTHER');

-- CreateEnum
CREATE TYPE "MoneyOutKind" AS ENUM ('VENDOR_PAYMENT', 'REFUND');

-- CreateEnum
CREATE TYPE "CancellationQuoteStatus" AS ENUM ('PROPOSED', 'APPROVED', 'DISCARDED');

-- AlterTable
ALTER TABLE "Trip" ADD COLUMN     "depositWaivedAt" TIMESTAMP(3),
ADD COLUMN     "depositWaivedById" TEXT;

-- AlterTable
ALTER TABLE "TripQuote" ADD COLUMN     "breakdown" JSONB;

-- AlterTable
ALTER TABLE "Vendor" ADD COLUMN     "freeCancellationHours" INTEGER,
ADD COLUMN     "lateCancellationChargePercent" INTEGER;

-- CreateTable
CREATE TABLE "BillingSettings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "depositPercent" INTEGER NOT NULL,
    "balanceWeeksBeforeTravel" INTEGER NOT NULL,
    "invoicePrefix" TEXT NOT NULL,
    "companyName" TEXT NOT NULL,
    "companyAddress" TEXT NOT NULL,
    "companyEmail" TEXT NOT NULL,
    "bankDetails" TEXT NOT NULL,
    "status" "PriceStatus" NOT NULL DEFAULT 'ASSUMED',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BillingSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InvoiceCounter" (
    "year" INTEGER NOT NULL,
    "last" INTEGER NOT NULL,

    CONSTRAINT "InvoiceCounter_pkey" PRIMARY KEY ("year")
);

-- CreateTable
CREATE TABLE "Invoice" (
    "id" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "sequence" INTEGER NOT NULL,
    "kind" "InvoiceKind" NOT NULL DEFAULT 'INVOICE',
    "tripId" TEXT NOT NULL,
    "quoteId" TEXT,
    "creditsInvoiceId" TEXT,
    "billTo" "BillTo" NOT NULL,
    "agencyId" TEXT,
    "clientId" TEXT NOT NULL,
    "billToSnapshot" JSONB NOT NULL,
    "companySnapshot" JSONB NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'GBP',
    "rates" JSONB NOT NULL,
    "totalGbp" DECIMAL(10,2) NOT NULL,
    "status" "InvoiceStatus" NOT NULL DEFAULT 'ISSUED',
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dueAt" TIMESTAMP(3) NOT NULL,
    "issuedById" TEXT,
    "voidedAt" TIMESTAMP(3),

    CONSTRAINT "Invoice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InvoiceLine" (
    "id" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "kind" "InvoiceLineKind" NOT NULL,
    "description" TEXT NOT NULL,
    "vendorId" TEXT,
    "itineraryItemId" TEXT,
    "quantity" INTEGER NOT NULL,
    "unitCostLocal" DECIMAL(12,2),
    "costCurrency" TEXT,
    "unitAmountGbp" DECIMAL(10,2) NOT NULL,
    "amountGbp" DECIMAL(10,2) NOT NULL,
    "isPureAgentCost" BOOLEAN NOT NULL,

    CONSTRAINT "InvoiceLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaymentSchedule" (
    "id" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "kind" "PaymentScheduleKind" NOT NULL,
    "amountGbp" DECIMAL(10,2) NOT NULL,
    "dueAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PaymentSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "amountGbp" DECIMAL(10,2) NOT NULL,
    "method" "PaymentMethod" NOT NULL,
    "provider" TEXT NOT NULL,
    "providerReference" TEXT,
    "receivedAt" TIMESTAMP(3) NOT NULL,
    "recordedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MoneyOut" (
    "id" TEXT NOT NULL,
    "tripId" TEXT NOT NULL,
    "kind" "MoneyOutKind" NOT NULL,
    "vendorId" TEXT,
    "amountGbp" DECIMAL(10,2) NOT NULL,
    "paidAt" TIMESTAMP(3) NOT NULL,
    "reference" TEXT,
    "recordedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MoneyOut_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CancellationQuote" (
    "id" TEXT NOT NULL,
    "tripId" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "computedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lines" JSONB NOT NULL,
    "totalGbp" DECIMAL(10,2) NOT NULL,
    "status" "CancellationQuoteStatus" NOT NULL DEFAULT 'PROPOSED',
    "decidedById" TEXT,
    "decidedAt" TIMESTAMP(3),

    CONSTRAINT "CancellationQuote_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Invoice_number_key" ON "Invoice"("number");

-- CreateIndex
CREATE INDEX "Invoice_tripId_idx" ON "Invoice"("tripId");

-- CreateIndex
CREATE INDEX "Invoice_agencyId_issuedAt_idx" ON "Invoice"("agencyId", "issuedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Invoice_year_sequence_key" ON "Invoice"("year", "sequence");

-- CreateIndex
CREATE UNIQUE INDEX "InvoiceLine_invoiceId_position_key" ON "InvoiceLine"("invoiceId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentSchedule_invoiceId_kind_key" ON "PaymentSchedule"("invoiceId", "kind");

-- CreateIndex
CREATE INDEX "Payment_invoiceId_idx" ON "Payment"("invoiceId");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_provider_providerReference_key" ON "Payment"("provider", "providerReference");

-- CreateIndex
CREATE INDEX "MoneyOut_tripId_idx" ON "MoneyOut"("tripId");

-- CreateIndex
CREATE INDEX "CancellationQuote_tripId_status_idx" ON "CancellationQuote"("tripId", "status");

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_quoteId_fkey" FOREIGN KEY ("quoteId") REFERENCES "TripQuote"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_agencyId_fkey" FOREIGN KEY ("agencyId") REFERENCES "Agency"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_creditsInvoiceId_fkey" FOREIGN KEY ("creditsInvoiceId") REFERENCES "Invoice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InvoiceLine" ADD CONSTRAINT "InvoiceLine_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentSchedule" ADD CONSTRAINT "PaymentSchedule_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MoneyOut" ADD CONSTRAINT "MoneyOut_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MoneyOut" ADD CONSTRAINT "MoneyOut_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CancellationQuote" ADD CONSTRAINT "CancellationQuote_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CancellationQuote" ADD CONSTRAINT "CancellationQuote_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Money must be sane at the database too (AC6).
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_total_positive" CHECK ("totalGbp" > 0);
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_currency_gbp" CHECK ("currency" = 'GBP');
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_credit_note_links" CHECK (("kind" = 'CREDIT_NOTE') = ("creditsInvoiceId" IS NOT NULL));
ALTER TABLE "InvoiceLine" ADD CONSTRAINT "InvoiceLine_quantity_positive" CHECK ("quantity" > 0);
ALTER TABLE "PaymentSchedule" ADD CONSTRAINT "PaymentSchedule_amount_positive" CHECK ("amountGbp" > 0);
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_amount_positive" CHECK ("amountGbp" > 0);
ALTER TABLE "MoneyOut" ADD CONSTRAINT "MoneyOut_amount_positive" CHECK ("amountGbp" > 0);
ALTER TABLE "BillingSettings" ADD CONSTRAINT "BillingSettings_deposit_range" CHECK ("depositPercent" BETWEEN 0 AND 100 AND "balanceWeeksBeforeTravel" BETWEEN 0 AND 52);
ALTER TABLE "Vendor" ADD CONSTRAINT "Vendor_cancellation_numbers" CHECK (("freeCancellationHours" IS NULL OR "freeCancellationHours" BETWEEN 0 AND 8760) AND ("lateCancellationChargePercent" IS NULL OR "lateCancellationChargePercent" BETWEEN 0 AND 100));
