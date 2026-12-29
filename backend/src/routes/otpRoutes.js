import express from 'express';
import {
  requestOTPController,
  verifyOTPController,
  verifyMagicLinkController
} from '../controllers/otp.js';
import { rateLimit } from '../middlewares/rateLimit.js';
import { validate } from '../middlewares/validate.js';
import { magicLinkSchema, requestOTPSchema, verifyOTPSchema } from '../validation/otpValidetion.js';

const router = express.Router();

router.post('/request', rateLimit('requestCode'), validate(requestOTPSchema), requestOTPController);
router.post('/verify', rateLimit('verifyCode'), validate(verifyOTPSchema), verifyOTPController);
router.post('/magic-link', rateLimit('magicLink'), validate(magicLinkSchema), verifyMagicLinkController);

export default router;
