-- The core migration creates PaymentMethod after the March feature migration.
ALTER TYPE "PaymentMethod" ADD VALUE IF NOT EXISTS 'MOMO';
ALTER TYPE "PaymentMethod" ADD VALUE IF NOT EXISTS 'VNPAY';
ALTER TYPE "PaymentMethod" ADD VALUE IF NOT EXISTS 'SEPAY';

CREATE TYPE "OcopStatus" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED');

CREATE TABLE "OcopSubmission" (
    "productId" INTEGER NOT NULL,
    "producer" VARCHAR(200) NOT NULL,
    "province" VARCHAR(120) NOT NULL,
    "stars" INTEGER NOT NULL,
    "certificate" VARCHAR(120) NOT NULL,
    "description" TEXT NOT NULL,
    "evidence" BYTEA NOT NULL,
    "evidenceType" VARCHAR(40) NOT NULL,
    "status" "OcopStatus" NOT NULL DEFAULT 'PENDING',
    "publicCode" VARCHAR(36),
    "reviewReason" VARCHAR(1000),
    "reviewedById" INTEGER,
    "reviewedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "OcopSubmission_pkey" PRIMARY KEY ("productId"),
    CONSTRAINT "OcopSubmission_stars_check" CHECK ("stars" BETWEEN 3 AND 5),
    CONSTRAINT "OcopSubmission_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "OcopSubmission_publicCode_key" ON "OcopSubmission"("publicCode");
CREATE INDEX "OcopSubmission_status_province_idx" ON "OcopSubmission"("status", "province");

ALTER TABLE "PaymentTransaction" ADD COLUMN "providerEventId" VARCHAR(120);
CREATE UNIQUE INDEX "PaymentTransaction_providerEventId_key" ON "PaymentTransaction"("providerEventId");
