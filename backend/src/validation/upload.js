import { z } from "zod";
import { DOCUMENT_TYPES, IMAGE_TYPES, MAX_FILE_BYTES } from "../services/s3-service.js";

const upload = (types) =>
  z.object({
    filename: z.string().min(1).max(255),
    contentType: z.enum(types, { message: "نوع الملف غير مسموح" }),
    size: z.number().int().min(1).max(MAX_FILE_BYTES, { message: "حجم الملف أكبر من 10MB" }),
  });

export const documentUploadSchema = upload(DOCUMENT_TYPES);
export const imageUploadSchema = upload(IMAGE_TYPES);
