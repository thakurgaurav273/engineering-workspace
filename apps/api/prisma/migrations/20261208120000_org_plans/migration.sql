-- CreateEnum
CREATE TYPE "Plan" AS ENUM ('FREE', 'TEAM', 'BUSINESS');

-- CreateEnum
CREATE TYPE "BillingCycle" AS ENUM ('MONTHLY', 'YEARLY');

-- AlterTable
ALTER TABLE "Organization" ADD COLUMN     "billingCycle" "BillingCycle",
ADD COLUMN     "plan" "Plan" NOT NULL DEFAULT 'FREE',
ADD COLUMN     "planRenewsAt" TIMESTAMP(3),
ADD COLUMN     "planUpdatedAt" TIMESTAMP(3);

-- Grandfather: organizations that existed before plans keep everything they had (Team covers
-- the Business app). New organizations start on FREE via the column default.
UPDATE "Organization" SET "plan" = 'TEAM', "planUpdatedAt" = NOW();

-- CreateIndex: the org-facing audit log (Business plan) lists one organization newest first.
CREATE INDEX "AuditLog_orgId_createdAt_idx" ON "AuditLog"("orgId", "createdAt");
