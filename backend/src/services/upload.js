import { DeleteObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { data_config } from '../config/config.js';
import prisma from '../config/db.js';
import { buildStorageKey } from '../utils/storage-key.js';

const s3 = new S3Client({
  region: data_config.region,
  endpoint: data_config.endpoint || undefined,
  forcePathStyle: !!data_config.endpoint,
  credentials: {
    accessKeyId: data_config.accessKeyId,
    secretAccessKey: data_config.secretAccessKey,
  },
});

export async function generatePresignedUrl(userId, filename, fileType) {
  const key = buildStorageKey('patients', userId, filename);
  const command = new PutObjectCommand({
    Bucket: data_config.bucketName,
    Key: key,
    ContentType: fileType,
  });
  const url = await getSignedUrl(s3, command, { expiresIn: 300 });
  return { url, key };
}


// Older keys were `patients/<filename>` with no owner, so two patients can share
// one, and unchecked keys could point anywhere. Delete only an unshared report.
export async function deleteReportFile(key) {
  if (!key?.startsWith('patients/')) return;
  if (await prisma.patient.count({ where: { medical_reports_url: key } })) return;

  try {
    await s3.send(
      new DeleteObjectCommand({ Bucket: data_config.bucketName, Key: key })
    );
  } catch (err) {
    // The new report is already saved, so don't fail the request.
    console.error('failed to delete replaced report:', err);
  }
}