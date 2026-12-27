import { z } from "zod";

export const requestStatusSchema = z.object({
  status: z.enum(["PENDING", "INPROGRESS", "ASSIGNED", "COMPLETED", "REJECTED"]),
  inventory_id: z.coerce.number().int().positive().nullish(),
});
