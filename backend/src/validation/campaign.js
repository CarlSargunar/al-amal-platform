import { z } from "zod";

// Unknown fields are stripped, so org_id, collected_amount and the read-only
// imageUrl that the edit form sends back never reach the database.
const fields = {
  title: z.string().min(1),
  description: z.string(),
  image: z.string(),
  target_amount: z.coerce.number().int().min(0),
  start_date: z.coerce.date(),
  end_date: z.coerce.date(),
  status: z.enum(["ACTIVE", "COMPLETED", "CANCELED"]),
};

export const campaignCreateSchema = z.object({
  ...fields,
  description: fields.description.default(""),
  image: fields.image.default(""),
  status: fields.status.default("ACTIVE"),
});

export const campaignUpdateSchema = z.object(fields).partial();
