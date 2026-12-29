import { z } from 'zod';

const username = z.email({ message: 'Invalid email format' }).max(254);

export const requestOTPSchema = z.object({ username });

export const verifyOTPSchema = z.object({
  username,
  code: z.string().regex(/^\d{6}$/, { message: 'OTP must be 6 digits' }),
});

export const magicLinkSchema = z.object({ token: z.string().min(1).max(200) });
