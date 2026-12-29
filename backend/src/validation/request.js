import { z } from "zod";

export const requestStatusSchema = z.object({
  status: z.enum(["PENDING", "INPROGRESS", "ASSIGNED", "COMPLETED", "REJECTED"]),
  inventory_id: z.coerce.number().int().positive().max(2147483647).nullish(),
}).refine((r) => r.inventory_id == null || ["ASSIGNED", "COMPLETED"].includes(r.status), {
  message: "An item can only be given with ASSIGNED or COMPLETED",
  path: ["inventory_id"],
});
