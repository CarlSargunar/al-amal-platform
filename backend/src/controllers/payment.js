import { logError } from '../utils/log.js';
import prisma from "../config/db.js";
import { createPayment } from "../services/stripe.js";

const handleCreatePayment = async (req, res) => {
    try {
        const { amount, campaigns_id } = req.body;

        const campaign = await prisma.campaigns.findFirst({
            where: { id: campaigns_id, organization: { approval: "APPROVED" } },
            select: { id: true, status: true },
        });
        if (!campaign) {
            return res.status(404).json({ error: "الحملة غير موجودة" });
        }
        if (campaign.status !== "ACTIVE") {
            return res.status(409).json({ error: "هذه الحملة لا تستقبل التبرعات حالياً" });
        }

        const paymentIntent = await createPayment({
            amount,
            donorId: req.user.donor.id,
            campaignId: campaign.id,
        });

        // Stripe confirms the payment through the webhook, which records the donation.
        res.status(200).json({
            message: "Payment created successfully",
            clientSecret: paymentIntent.client_secret,
            paymentIntentId: paymentIntent.id,
        });
    } catch (err) {
        logError('handleCreatePayment error', err);
        res.status(500).json({ message: "failed to create payment" });
    }
}

export { handleCreatePayment };
