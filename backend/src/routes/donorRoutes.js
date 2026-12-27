import express from 'express';
import { createDonorController,getDonorByUser } from '../controllers/donor.js';
import { getCampaigns } from '../controllers/compaign.js';
import { requireRole, requireSelf } from '../middlewares/authorize.js';
import { getMyDonationsController } from '../controllers/mydonationController.js';
import { handleCreatePayment, handleConfirmDonation } from '../controllers/payment.js';
const router = express.Router();
const donorOnly = requireRole('DONOR');

router.post('/form', donorOnly, createDonorController);
router.get('/dashboard', donorOnly, getCampaigns);
router.get('/my-donations', donorOnly, getMyDonationsController);
router.post('/create-payment', donorOnly, handleCreatePayment);
router.post("/confirm-donation", donorOnly, handleConfirmDonation);
router.get('/by-user/:userId', requireSelf('userId'), getDonorByUser);


export default router;
