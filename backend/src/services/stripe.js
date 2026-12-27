import Stripe from 'stripe';

// Created on first use so a missing STRIPE_SECRET_KEY only breaks payments,
// not every route in the serverless function.
let stripe;
const getStripe = () => {
    if (!stripe) {
        if (!process.env.STRIPE_SECRET_KEY) {
            throw new Error('STRIPE_SECRET_KEY is not set');
        }
        stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    }
    return stripe;
};

// The webhook reads the donor and campaign back from the metadata, so they come
// from the server and can't be changed by the browser after payment.
export const createPayment = ({ amount, donorId, campaignId }) =>
    getStripe().paymentIntents.create({
        amount: amount * 100,
        payment_method_types: ['card'],
        currency: 'usd',
        metadata: {
            donor_id: String(donorId),
            campaign_id: String(campaignId),
        },
    });

export const constructWebhookEvent = (rawBody, signature) => {
    if (!process.env.STRIPE_WEBHOOK_SECRET) {
        throw new Error('STRIPE_WEBHOOK_SECRET is not set');
    }
    return getStripe().webhooks.constructEvent(
        rawBody,
        signature,
        process.env.STRIPE_WEBHOOK_SECRET
    );
};
