-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('BANK_TRANSFER', 'COD', 'STORE_CASH');

-- CreateEnum
CREATE TYPE "OrderChannel" AS ENUM ('ONLINE', 'POS');

-- CreateEnum
CREATE TYPE "PosTabStatus" AS ENUM ('OPEN', 'CHECKED_OUT', 'CANCELLED');

-- CreateEnum
CREATE TYPE "OutboxStatus" AS ENUM ('PENDING', 'PROCESSING', 'PROCESSED', 'FAILED');

-- AlterEnum
ALTER TYPE "PaymentStatus" ADD VALUE 'CANCELLED';

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "cancelReason" VARCHAR(1000),
ADD COLUMN     "cancelledAt" TIMESTAMP(3),
ADD COLUMN     "channel" "OrderChannel" NOT NULL DEFAULT 'ONLINE',
ADD COLUMN     "confirmedAt" TIMESTAMP(3),
ADD COLUMN     "currency" VARCHAR(10) NOT NULL DEFAULT 'VND',
ADD COLUMN     "deliveredAt" TIMESTAMP(3),
ADD COLUMN     "discountAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "idempotencyKey" VARCHAR(120),
ADD COLUMN     "note" VARCHAR(1000),
ADD COLUMN     "orderNumber" VARCHAR(120),
ADD COLUMN     "posTabId" INTEGER,
ADD COLUMN     "shippedAt" TIMESTAMP(3),
ADD COLUMN     "shippingFee" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "subtotal" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "taxAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "totalAmount" DOUBLE PRECISION NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "cancelledAt" TIMESTAMP(3),
ADD COLUMN     "code" VARCHAR(100),
ADD COLUMN     "currency" VARCHAR(10) NOT NULL DEFAULT 'VND',
ADD COLUMN     "expiresAt" TIMESTAMP(3),
ADD COLUMN     "failureReason" VARCHAR(500),
ADD COLUMN     "gateway" VARCHAR(100) NOT NULL DEFAULT 'INTERNAL',
ADD COLUMN     "idempotencyKey" VARCHAR(120),
ADD COLUMN     "metadata" JSONB,
ADD COLUMN     "method" "PaymentMethod" NOT NULL DEFAULT 'BANK_TRANSFER',
ADD COLUMN     "paidAt" TIMESTAMP(3),
ADD COLUMN     "referenceNumber" VARCHAR(255),
ALTER COLUMN "status" SET DEFAULT 'PENDING';

-- Backfill deterministic values for existing rows before adding NOT NULL/UNIQUE constraints.
UPDATE "Order"
SET "orderNumber" = CONCAT(
  'ORD-',
  UPPER(SUBSTRING(md5("id"::text || clock_timestamp()::text), 1, 12))
)
WHERE "orderNumber" IS NULL;

UPDATE "Payment"
SET "code" = CONCAT(
  'PAY-',
  UPPER(SUBSTRING(md5("id"::text || clock_timestamp()::text), 1, 12))
)
WHERE "code" IS NULL;

ALTER TABLE "Order"
ALTER COLUMN "orderNumber" SET NOT NULL;

ALTER TABLE "Payment"
ALTER COLUMN "code" SET NOT NULL;

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "slug" VARCHAR(500);

-- AlterTable
ALTER TABLE "SKU" ADD COLUMN     "barcode" VARCHAR(100),
ADD COLUMN     "reservedStock" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "UserRole" (
    "userId" INTEGER NOT NULL,
    "roleId" INTEGER NOT NULL,
    "assignedById" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserRole_pkey" PRIMARY KEY ("userId","roleId")
);

INSERT INTO "UserRole" ("userId", "roleId", "createdAt")
SELECT "id", "roleId", CURRENT_TIMESTAMP
FROM "User"
ON CONFLICT ("userId", "roleId") DO NOTHING;

-- CreateTable
CREATE TABLE "PosTab" (
    "id" SERIAL NOT NULL,
    "code" VARCHAR(100) NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "status" "PosTabStatus" NOT NULL DEFAULT 'OPEN',
    "note" VARCHAR(1000),
    "shopId" INTEGER NOT NULL,
    "createdById" INTEGER NOT NULL,
    "customerId" INTEGER,
    "checkedOutAt" TIMESTAMP(3),
    "closedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PosTab_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PosTabItem" (
    "id" SERIAL NOT NULL,
    "tabId" INTEGER NOT NULL,
    "skuId" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unitPrice" DOUBLE PRECISION NOT NULL,
    "note" VARCHAR(500),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PosTabItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OutboxEvent" (
    "id" TEXT NOT NULL,
    "aggregateType" VARCHAR(100) NOT NULL,
    "aggregateId" VARCHAR(100) NOT NULL,
    "eventType" VARCHAR(150) NOT NULL,
    "payload" JSONB NOT NULL,
    "status" "OutboxStatus" NOT NULL DEFAULT 'PENDING',
    "availableAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMP(3),
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lastError" VARCHAR(1000),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OutboxEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "UserRole_roleId_idx" ON "UserRole"("roleId");

-- CreateIndex
CREATE INDEX "UserRole_assignedById_idx" ON "UserRole"("assignedById");

-- CreateIndex
CREATE UNIQUE INDEX "PosTab_code_key" ON "PosTab"("code");

-- CreateIndex
CREATE INDEX "PosTab_shopId_status_updatedAt_idx" ON "PosTab"("shopId", "status", "updatedAt");

-- CreateIndex
CREATE INDEX "PosTab_createdById_status_idx" ON "PosTab"("createdById", "status");

-- CreateIndex
CREATE INDEX "PosTab_customerId_idx" ON "PosTab"("customerId");

-- CreateIndex
CREATE INDEX "PosTabItem_skuId_idx" ON "PosTabItem"("skuId");

-- CreateIndex
CREATE UNIQUE INDEX "PosTabItem_tabId_skuId_key" ON "PosTabItem"("tabId", "skuId");

-- CreateIndex
CREATE INDEX "OutboxEvent_status_availableAt_idx" ON "OutboxEvent"("status", "availableAt");

-- CreateIndex
CREATE INDEX "OutboxEvent_aggregateType_aggregateId_idx" ON "OutboxEvent"("aggregateType", "aggregateId");

-- CreateIndex
CREATE UNIQUE INDEX "Order_orderNumber_key" ON "Order"("orderNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Order_idempotencyKey_key" ON "Order"("idempotencyKey");

-- CreateIndex
CREATE UNIQUE INDEX "Order_posTabId_key" ON "Order"("posTabId");

-- CreateIndex
CREATE INDEX "Order_orderNumber_idx" ON "Order"("orderNumber");

-- CreateIndex
CREATE INDEX "Order_userId_status_deletedAt_idx" ON "Order"("userId", "status", "deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_code_key" ON "Payment"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_idempotencyKey_key" ON "Payment"("idempotencyKey");

-- CreateIndex
CREATE INDEX "Payment_status_method_idx" ON "Payment"("status", "method");

-- CreateIndex
CREATE INDEX "Payment_code_idx" ON "Payment"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Product_slug_key" ON "Product"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "SKU_barcode_key" ON "SKU"("barcode");

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_posTabId_fkey" FOREIGN KEY ("posTabId") REFERENCES "PosTab"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "UserRole" ADD CONSTRAINT "UserRole_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "UserRole" ADD CONSTRAINT "UserRole_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "UserRole" ADD CONSTRAINT "UserRole_assignedById_fkey" FOREIGN KEY ("assignedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "PosTab" ADD CONSTRAINT "PosTab_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "PosTab" ADD CONSTRAINT "PosTab_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "PosTab" ADD CONSTRAINT "PosTab_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "PosTabItem" ADD CONSTRAINT "PosTabItem_tabId_fkey" FOREIGN KEY ("tabId") REFERENCES "PosTab"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "PosTabItem" ADD CONSTRAINT "PosTabItem_skuId_fkey" FOREIGN KEY ("skuId") REFERENCES "SKU"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
