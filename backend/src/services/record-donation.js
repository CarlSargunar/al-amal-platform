import prisma from "../config/db.js";

// Records a payment that Stripe has confirmed. Everything comes from the signed
// PaymentIntent. Safe to call more than once for the same payment.
export const recordDonation = async (paymentIntent) => {
  const { id, amount_received, currency, metadata } = paymentIntent;

  // Not created by this app: other payments can share the Stripe account.
  if (!metadata?.donor_id || !metadata?.campaign_id) {
    console.warn(`Ignoring payment ${id}: no donation metadata`);
    return;
  }

  // Campaign totals are whole US dollars, and createPayment only makes those.
  if (currency !== "usd" || amount_received < 100 || amount_received % 100 !== 0) {
    throw new Error(`Payment ${id} can't be recorded: ${amount_received} ${currency}`);
  }

  const amount = amount_received / 100;
  const campaigns_id = Number(metadata.campaign_id);

  try {
    await prisma.$transaction([
      prisma.donations.create({
        data: {
          donor_id: Number(metadata.donor_id),
          campaigns_id,
          amount,
          paymentMethod: "card",
          stripePaymentId: id,
        },
      }),
      prisma.campaigns.update({
        where: { id: campaigns_id },
        data: { collected_amount: { increment: amount } },
      }),
    ]);
  } catch (err) {
    // stripePaymentId is unique: Stripe sent this event again, and the
    // transaction rolled back, so the total didn't change.
    if (err.code === "P2002") return;
    throw err;
  }
};

// Lowers the campaign total after a refund. Stripe reports the total refunded so
// far, so repeated and late events change nothing.
export const recordRefund = async (charge) => {
  const { payment_intent, amount_refunded, metadata } = charge;
  const stripePaymentId = typeof payment_intent === "string" ? payment_intent : payment_intent?.id;

  await prisma.$transaction(async (tx) => {
    const [donation] = await tx.$queryRaw`
      SELECT "id", "amount", "refunded_cents", "campaigns_id" FROM "Donations"
      WHERE "stripePaymentId" = ${stripePaymentId ?? null} FOR UPDATE`;

    if (!donation) {
      // Stripe copies the payment's metadata to the charge. With it, this is our
      // donation and its payment event hasn't arrived yet: fail, so Stripe retries.
      if (metadata?.donor_id && metadata?.campaign_id) {
        throw new Error("Refund received before its donation");
      }
      return;
    }
    if (amount_refunded <= donation.refunded_cents) return;

    // Totals are whole dollars, so a part-dollar refund lowers the total by the full
    // dollar: it must never show more than was kept.
    const kept = (refunded) => Math.floor((donation.amount * 100 - refunded) / 100);
    const decrement = kept(donation.refunded_cents) - kept(amount_refunded);

    await tx.donations.update({
      where: { id: donation.id },
      data: { refunded_cents: amount_refunded },
    });
    await tx.campaigns.update({
      where: { id: donation.campaigns_id },
      data: { collected_amount: { decrement } },
    });
  });
};
