-- Sign-in codes were stored in plain text. They expire within 15 minutes, so the
-- rows are removed instead of converted. Anyone signing in right now asks again.
DELETE FROM "EmailVerifications";
ALTER TABLE "EmailVerifications" DROP COLUMN "verification_code";
ALTER TABLE "EmailVerifications" ADD COLUMN "code_hash" TEXT NOT NULL;
ALTER TABLE "EmailVerifications" ADD COLUMN "attempts" INTEGER NOT NULL DEFAULT 0;
CREATE INDEX "EmailVerifications_user_id_idx" ON "EmailVerifications"("user_id");

CREATE TABLE "RateLimit" (
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "resets_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "RateLimit_pkey" PRIMARY KEY ("key")
);
CREATE INDEX "RateLimit_resets_at_idx" ON "RateLimit"("resets_at");

-- Every existing organization starts as pending too: nobody has checked them yet.
CREATE TYPE "OrganizationApproval" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
ALTER TABLE "Organization" ADD COLUMN "approval" "OrganizationApproval" NOT NULL DEFAULT 'PENDING';

ALTER TABLE "Donations" ADD COLUMN "refunded_cents" INTEGER NOT NULL DEFAULT 0;

-- The old update route accepted negative stock.
UPDATE "Prosthetic_Inventory" SET "quantity" = 0 WHERE "quantity" < 0;
ALTER TABLE "Prosthetic_Inventory" ADD CONSTRAINT "Prosthetic_Inventory_quantity_check" CHECK ("quantity" >= 0);
