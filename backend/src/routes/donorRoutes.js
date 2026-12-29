import express from 'express';
import { createDonorController,getDonorByUser } from '../controllers/donor.js';
import { getCampaigns } from '../controllers/compaign.js';
import { requireDonor, requireRole, requireSelf } from '../middlewares/authorize.js';
import { validate } from '../middlewares/validate.js';
import { createPaymentSchema } from '../validation/payment.js';
import { getMyDonationsController } from '../controllers/mydonationController.js';
import { handleCreatePayment } from '../controllers/payment.js';
const router = express.Router();
const donorOnly = requireRole('DONOR');

router.post('/form', donorOnly, createDonorController);
router.get('/dashboard', donorOnly, getCampaigns);
router.get('/my-donations', donorOnly, getMyDonationsController);
router.post('/create-payment', requireDonor, validate(createPaymentSchema), handleCreatePayment);
router.get('/by-user/:userId', requireSelf('userId'), getDonorByUser);


export default router;
