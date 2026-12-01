/*
  Warnings:

  - The values [ZALO] on the enum `SocialProvider` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `address` on the `UserTranslation` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE', 'OTHER');

-- CreateEnum
CREATE TYPE "AddressType" AS ENUM ('HOME', 'OFFICE', 'BILLING', 'OTHER');

-- AlterEnum
BEGIN;
CREATE TYPE "SocialProvider_new" AS ENUM ('GOOGLE', 'FACEBOOK');
ALTER TABLE "SocialAccount" ALTER COLUMN "provider" TYPE "SocialProvider_new" USING ("provider"::text::"SocialProvider_new");
ALTER TYPE "SocialProvider" RENAME TO "SocialProvider_old";
ALTER TYPE "SocialProvider_new" RENAME TO "SocialProvider";
DROP TYPE "public"."SocialProvider_old";
COMMIT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "dateOfBirth" TIMESTAMP(3),
ADD COLUMN     "gender" "Gender",
ADD COLUMN     "preferredLanguageId" VARCHAR(10);

-- AlterTable
ALTER TABLE "UserTranslation" DROP COLUMN "address",
ADD COLUMN     "name" VARCHAR(500);

-- CreateTable
CREATE TABLE "UserAddress" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "recipientName" VARCHAR(200) NOT NULL,
    "phoneNumber" VARCHAR(50) NOT NULL,
    "type" "AddressType" NOT NULL DEFAULT 'HOME',
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "provinceId" INTEGER NOT NULL,
    "provinceName" VARCHAR(200) NOT NULL,
    "districtId" INTEGER NOT NULL,
    "districtName" VARCHAR(200) NOT NULL,
    "wardCode" VARCHAR(20) NOT NULL,
    "wardName" VARCHAR(200) NOT NULL,
    "detail" VARCHAR(500) NOT NULL,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "postalCode" VARCHAR(20),
    "countryCode" VARCHAR(10) NOT NULL DEFAULT 'VN',
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "note" VARCHAR(500),
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserAddress_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "UserAddress_userId_deletedAt_idx" ON "UserAddress"("userId", "deletedAt");

-- CreateIndex
CREATE INDEX "UserAddress_userId_isDefault_idx" ON "UserAddress"("userId", "isDefault");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_preferredLanguageId_fkey" FOREIGN KEY ("preferredLanguageId") REFERENCES "Language"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "UserAddress" ADD CONSTRAINT "UserAddress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
