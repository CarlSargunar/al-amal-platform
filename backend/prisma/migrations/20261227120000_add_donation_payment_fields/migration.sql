-- schema.prisma already had these columns and this enum, but no migration created
-- them. A database updated with `prisma db push` may have them, so each step is
-- skipped if it is already done.

DO $$ BEGIN
  CREATE TYPE "DonationStatus" AS ENUM ('PENDING', 'SUCCEEDED', 'FAILED');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- 'card' is the only payment method the app has ever recorded. The default fills
-- existing rows and is then removed to match schema.prisma.
ALTER TABLE "Donations" ADD COLUMN IF NOT EXISTS "paymentMethod" TEXT NOT NULL DEFAULT 'card';
ALTER TABLE "Donations" ALTER COLUMN "paymentMethod" DROP DEFAULT;
ALTER TABLE "Donations" ADD COLUMN IF NOT EXISTS "stripePaymentId" TEXT;

-- One Stripe payment is one donation. Duplicates can exist from before payments
-- were verified. They need checking against Stripe, not deleting automatically.
DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM "Donations"
    WHERE "stripePaymentId" IS NOT NULL
    GROUP BY "stripePaymentId"
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION 'Donations has duplicate stripePaymentId values. Reconcile them with Stripe, run "prisma migrate resolve --rolled-back 20261227120000_add_donation_payment_fields", then deploy again.';
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS "Donations_stripePaymentId_key" ON "Donations"("stripePaymentId");
