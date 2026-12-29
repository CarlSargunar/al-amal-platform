import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import s3 from "../config/s3-client.js";
import { data_config } from "../config/config.js";
import { CustomError } from "../middlewares/error.js";
import { logError } from "../utils/log.js";
import { buildStorageKey } from "../utils/storage-key.js";

const Bucket = data_config.bucketName;
export const MAX_FILE_BYTES = 10 * 1024 * 1024;

// The first bytes of each allowed type. A file's name and declared type prove nothing.
const signatures = {
  "application/pdf": Buffer.from("%PDF-"),
  "image/jpeg": Buffer.from([0xff, 0xd8, 0xff]),
  "image/png": Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
};
export const DOCUMENT_TYPES = Object.keys(signatures);
export const IMAGE_TYPES = ["image/jpeg", "image/png"];

const invalidFile = (types) => {
  const allowed = types.includes("application/pdf") ? "PDF أو JPEG أو PNG" : "JPEG أو PNG";
  return new CustomError({ message: `الملف يجب أن يكون ${allowed} وبحجم أقصى 10MB`, status: 400 });
};

// The type and size are part of the signature, so storage refuses anything else.
export async function createUploadUrl(scope, userId, { filename, contentType, size }) {
  const key = buildStorageKey(scope, userId, filename);
  const url = await getSignedUrl(
    s3,
    new PutObjectCommand({ Bucket, Key: key, ContentType: contentType, ContentLength: size }),
    { expiresIn: 300, signableHeaders: new Set(["host", "content-type", "content-length"]) }
  );
  return { url, key };
}

export async function deleteFile(key) {
  try {
    await s3.send(new DeleteObjectCommand({ Bucket, Key: key }));
  } catch (err) {
    // Cleaning up must not fail the user's request.
    logError("deleteFile", err);
  }
}

// Call before saving a key: checks what was really uploaded.
export async function assertUploadedFile(key, types = DOCUMENT_TYPES) {
  let size, start;
  try {
    ({ ContentLength: size } = await s3.send(new HeadObjectCommand({ Bucket, Key: key })));
    if (size > 0 && size <= MAX_FILE_BYTES) {
      const { Body } = await s3.send(new GetObjectCommand({ Bucket, Key: key, Range: "bytes=0-7" }));
      start = Buffer.from(await Body.transformToByteArray());
    }
  } catch (err) {
    if (err.name === "NotFound" || err.name === "NoSuchKey") throw invalidFile(types);
    throw err;
  }
  const valid = start && types.some((type) => start.subarray(0, signatures[type].length).equals(signatures[type]));
  if (valid) return;
  await deleteFile(key);
  throw invalidFile(types);
}

// Signs organization documents and campaign images only. Rows saved before keys
// were checked could point at a patient's medical report.
export async function getSignedUrlForFile(key) {
  if (!key.startsWith("organizations/")) return null;
  return getSignedUrl(s3, new GetObjectCommand({ Bucket, Key: key }), { expiresIn: 60 * 5 });
}
