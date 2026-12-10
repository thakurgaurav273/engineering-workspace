-- Custom roles (Business plan): an organization's own roles that grant extra permissions to
-- its members. Built-in roles keep orgId NULL.

-- AlterTable
ALTER TABLE "AuthzRole" ADD COLUMN     "orgId" TEXT;

-- CreateIndex
CREATE INDEX "AuthzRole_orgId_idx" ON "AuthzRole"("orgId");

-- CreateIndex
CREATE UNIQUE INDEX "AuthzRole_orgId_name_key" ON "AuthzRole"("orgId", "name");

-- AddForeignKey
ALTER TABLE "AuthzRole" ADD CONSTRAINT "AuthzRole_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
