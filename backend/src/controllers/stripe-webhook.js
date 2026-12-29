import { constructWebhookEvent } from "../services/stripe.js";
import { recordDonation, recordRefund } from "../services/record-donation.js";

export const handleStripeWebhook = async (req, res) => {
  let event;
  try {
    event = constructWebhookEvent(req.body, req.headers["stripe-signature"]);
  } catch (err) {
    if (err.type !== "StripeSignatureVerificationError") throw err;
    return res.status(400).json({ message: "Invalid signature" });
  }

  // An error here returns 500, so Stripe retries and shows the failed delivery.
  if (event.type === "payment_intent.succeeded") {
    await recordDonation(event.data.object);
  } else if (event.type === "charge.refunded") {
    await recordRefund(event.data.object);
  }

  res.json({ received: true });
};
