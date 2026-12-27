import { PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import s3 from "../config/s3-client.js";
import { buildStorageKey } from "../utils/storage-key.js";
import dotenv from "dotenv";
dotenv.config();

export async function generatePresignedUrl(userId, filename, contentType) {
  const key = buildStorageKey("organizations", userId, filename);

  const command = new PutObjectCommand({
    Bucket: process.env.S3_BUCKET_NAME,
    Key: key,
    ContentType: contentType,
  });

  const url = await getSignedUrl(s3, command, { expiresIn: 300 });
  return { url, key };
}

// Signs organization documents and campaign images only. Rows saved before keys
// were checked could point at a patient's medical report.
export async function getSignedUrlForFile(key) {
  if (!key.startsWith("organizations/")) return null;

  const command = new GetObjectCommand({
    Bucket: process.env.S3_BUCKET_NAME,
    Key: key,
  });
  const url = await getSignedUrl(s3, command, { expiresIn: 60 * 5 });
  return url;
}
