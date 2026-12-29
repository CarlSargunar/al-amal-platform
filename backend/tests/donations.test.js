import assert from "node:assert/strict";
import { after, before, beforeEach, describe, mock, test } from "node:test";
import Stripe from "stripe";
import {
  api,
  baseUrl,
  close,
  createCampaign,
  createDonor,
  createOrg,
  createUser,
  prisma,
  unique,
} from "./helpers.js";

const secret = "whsec_test";
process.env.STRIPE_SECRET_KEY = "sk_test_unused";
process.env.STRIPE_WEBHOOK_SECRET = secret;
const stripe = new Stripe("sk_test_unused");

// Replaces the call to Stripe, so no test reaches the network.
const createIntent = mock.method(
  Object.getPrototypeOf(stripe.paymentIntents),
  "create",
  async () => ({ id: "pi_test", client_secret: "pi_test_secret" })
);

let org, donor, campaign;
before(async () => {
  ({ org } = await createOrg());
  donor = await createDonor();
});
beforeEach(async () => {
  createIntent.mock.resetCalls();
  campaign = await createCampaign(org);
});
after(close);

const intent = (data = {}) => ({
  id: unique("pi"),
  object: "payment_intent",
  amount_received: 5000,
  currency: "usd",
  metadata: { donor_id: String(donor.donor.id), campaign_id: String(campaign.id) },
  ...data,
});

const sendWebhook = async (object, { type = "payment_intent.succeeded", key = secret, tamper } = {}) => {
  const payload = JSON.stringify({ id: unique("evt"), object: "event", type, data: { object } });
  const signature = stripe.webhooks.generateTestHeaderString({ payload, secret: key });
  const res = await fetch(`${baseUrl}/api/stripe/webhook`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "stripe-signature": signature },
    body: tamper ? tamper(payload) : payload,
  });
  return res.status;
};

const state = async () => ({
  donations: await prisma.donations.count({ where: { campaigns_id: campaign.id } }),
  total: (await prisma.campaigns.findUnique({ where: { id: campaign.id } })).collected_amount,
});

describe("create-payment", () => {
  const pay = (body, as = donor.user) => api("POST", "/donor/create-payment", { as, body });

  test("takes the donor from the session and stores it in the payment", async () => {
    const res = await pay({ donor_id: 999, campaigns_id: campaign.id, amount: 50 });
    assert.equal(res.status, 200);
    assert.equal(res.body.clientSecret, "pi_test_secret");
    const [params] = createIntent.mock.calls[0].arguments;
    assert.equal(params.amount, 5000);
    assert.deepEqual(params.metadata, {
      donor_id: String(donor.donor.id),
      campaign_id: String(campaign.id),
    });
    assert.deepEqual(await state(), { donations: 0, total: 0 });
  });

  test("rejects bad amounts, inactive campaigns and users without a donor profile", async () => {
    for (const amount of [undefined, 0, -5, 10.5, "50", 1000000]) {
      assert.equal((await pay({ campaigns_id: campaign.id, amount })).status, 400, String(amount));
    }
    assert.equal((await pay({ campaigns_id: 2147483647, amount: 50 })).status, 404);
    const closed = await createCampaign(org, { status: "COMPLETED" });
    assert.equal((await pay({ campaigns_id: closed.id, amount: 50 })).status, 409);
    const incomplete = await createUser("DONOR");
    assert.equal((await pay({ campaigns_id: campaign.id, amount: 50 }, incomplete)).status, 403);
    assert.equal(createIntent.mock.callCount(), 0);
  });
});

const refund = (amount_refunded, payment, data = {}) => ({
  id: unique("ch"),
  object: "charge",
  payment_intent: payment.id,
  amount: 5000,
  amount_refunded,
  metadata: payment.metadata,
  ...data,
});

describe("refunds", () => {
  const options = { type: "charge.refunded" };

  test("a refund lowers the campaign total once, even if Stripe repeats it", async () => {
    const payment = intent();
    await sendWebhook(payment);
    const event = refund(5000, payment);
    const results = await Promise.all([1, 2, 3].map(() => sendWebhook(event, options)));
    assert.deepEqual(results, [200, 200, 200]);
    assert.equal((await state()).total, 0);
  });

  test("partial refunds add up, and a late older event changes nothing", async () => {
    const payment = intent();
    await sendWebhook(payment);
    await sendWebhook(refund(1050, payment), options);
    assert.equal((await state()).total, 39);
    await sendWebhook(refund(3000, payment), options);
    assert.equal((await state()).total, 20);
    await sendWebhook(refund(1050, payment), options);
    assert.equal((await state()).total, 20);
  });

  test("a refund that arrives before its donation is retried, others are ignored", async () => {
    assert.equal(await sendWebhook(refund(5000, intent()), options), 500);
    assert.equal(await sendWebhook(refund(5000, { id: unique("pi"), metadata: {} }), options), 200);
  });
});

describe("recording donations", () => {
  test("the browser can't record a donation", async () => {
    const res = await api("POST", "/donor/confirm-donation", {
      as: donor.user,
      body: { donor_id: donor.donor.id, campaigns_id: campaign.id, amount: 5000, stripePaymentId: "pi_fake" },
    });
    assert.equal(res.status, 404);
    assert.deepEqual(await state(), { donations: 0, total: 0 });
  });

  test("a forged, altered or unsigned webhook is rejected", async () => {
    assert.equal(await sendWebhook(intent(), { key: "whsec_wrong" }), 400);
    assert.equal(await sendWebhook(intent(), { tamper: (p) => p.replace("5000", "9000") }), 400);
    assert.equal((await api("POST", "/stripe/webhook", { body: { type: "x" } })).status, 400);
    assert.deepEqual(await state(), { donations: 0, total: 0 });
  });

  test("a confirmed payment is recorded with Stripe's amount", async () => {
    const payment = intent();
    assert.equal(await sendWebhook(payment), 200);
    assert.deepEqual(await state(), { donations: 1, total: 50 });
    const saved = await prisma.donations.findUnique({ where: { stripePaymentId: payment.id } });
    assert.equal(saved.donor_id, donor.donor.id);
    assert.equal(saved.amount, 50);
  });

  test("a repeated webhook creates one donation, even at the same time", async () => {
    const payment = intent();
    const statuses = await Promise.all(Array.from({ length: 5 }, () => sendWebhook(payment)));
    assert.deepEqual(statuses, [200, 200, 200, 200, 200]);
    assert.equal(await sendWebhook(payment), 200);
    assert.deepEqual(await state(), { donations: 1, total: 50 });
  });

  test("other events and unrelated payments are acknowledged but not recorded", async () => {
    assert.equal(await sendWebhook(intent(), { type: "payment_intent.payment_failed" }), 200);
    assert.equal(await sendWebhook(intent({ metadata: {} })), 200);
    assert.deepEqual(await state(), { donations: 0, total: 0 });
  });

  test("a payment that can't be recorded fails visibly and saves nothing", async () => {
    assert.equal(await sendWebhook(intent({ currency: "eur" })), 500);
    assert.equal(await sendWebhook(intent({ amount_received: 5050 })), 500);
    const metadata = { donor_id: "2147483647", campaign_id: String(campaign.id) };
    assert.equal(await sendWebhook(intent({ metadata })), 500);
    assert.deepEqual(await state(), { donations: 0, total: 0 });
  });
});
