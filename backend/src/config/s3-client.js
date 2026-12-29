import { S3Client } from "@aws-sdk/client-s3";
import { data_config } from "./config.js";

const s3 = new S3Client({
  region: data_config.region,
  endpoint: data_config.endpoint || undefined,
  forcePathStyle: !!data_config.endpoint,
  credentials: {
    accessKeyId: data_config.accessKeyId,
    secretAccessKey: data_config.secretAccessKey,
  },
  // Otherwise the signed URL demands a checksum that the browser doesn't send.
  requestChecksumCalculation: "WHEN_REQUIRED",
});

export default s3;
