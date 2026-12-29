import prisma from '../config/db.js';
import { deleteFile } from './s3-service.js';

// Older keys were `patients/<filename>` with no owner, so two patients can share
// one, and unchecked keys could point anywhere. Delete only an unshared report.
export async function deleteReportFile(key) {
  if (!key?.startsWith('patients/')) return;
  if (await prisma.patient.count({ where: { medical_reports_url: key } })) return;
  await deleteFile(key);
}
