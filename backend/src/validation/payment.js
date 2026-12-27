import { z } from "zod";

export const createPaymentSchema = z.object({
  campaigns_id: z.number().int().positive().max(2147483647),
  // Whole US dollars. Stripe's limit for one charge is $999,999.99.
  amount: z.number().int().min(1).max(999999),
});
