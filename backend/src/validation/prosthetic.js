import { z } from "zod";
import { ProstheticType } from "../generated/prisma/index.js";

const id = z.number().int().positive().max(2147483647);
const fields = {
  name: z.enum(Object.values(ProstheticType)),
  details: z.record(z.string().max(50), z.string().max(200)),
  quantity: z.number().int().min(0).max(100000),
};

export const prostheticCreateSchema = z.object({
  ...fields,
  details: fields.details.default({}),
  quantity: fields.quantity.default(1),
});
export const prostheticUpdateSchema = z.object(fields).partial().extend({ id });
export const prostheticDeleteSchema = z.object({ id });
