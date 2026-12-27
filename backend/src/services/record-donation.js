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
