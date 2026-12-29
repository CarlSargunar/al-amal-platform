import {
  createPatient,
  getPatientUserId,
  requestDetails,
  updatePatientInfo,
} from '../services/PatientService.js';
import { ProstheticType } from '../generated/prisma/index.js';
import { deleteReportFile } from '../services/upload.js';
import { assertUploadedFile, createUploadUrl } from '../services/s3-service.js';
import { isOwnStorageKey } from '../utils/storage-key.js';
import { CustomError } from '../middlewares/error.js';

const assertOwnReport = async (key, userId) => {
  if (!isOwnStorageKey(key, 'patients', userId)) {
    throw new CustomError({ message: 'Invalid medical_reports_url', status: 400 });
  }
  await assertUploadedFile(key);
};

export const getUploadUrl = async (req, res) => {
  res.json(await createUploadUrl('patients', req.user.id, req.body));
};

export const AddPatient = async (req, res, next) => {
  const {
    name,
    Phone,
    age,
    gender,
    city,
    disability_type,
    disability_percentage,
    medical_reports_url,
  } = req.body;
  await assertOwnReport(medical_reports_url, req.user.id);

  createPatient({
    user_id: req.user.id,
    name,
    Phone,
    age,
    gender,
    city,
    disability_type,
    disability_percentage,
    medical_reports_url,
  })
    .then((patient) => {
      res.status(201).json({
        message: 'Patient Added Successfully',
        status: 201,
        data: patient,
      });
    })
    .catch((err) => {
      next(err);
    });
};

export const GetAllProsthetic = (req, res) => {
  res.status(200).json({ prostheticTypes: Object.values(ProstheticType) });
};

export const GetRequestDetails = (req, res, next) => {
  const user_id = req.user.id;
  getPatientUserId(user_id)
    .then((patient) => {
      if (!patient) throw new CustomError({ message: 'Patient not found', status: 404 });
      return requestDetails(patient.id);
    })
    .then((request) => {
      res.status(200).json({
        message: `Request Details For this Patient `,
        status: 200,
        data: request,
      });
    })
    .catch((err) => {
      next(err);
    });
};

export const EditRequestDetails = async (req, res) => {
  const patient = await getPatientUserId(req.user.id);
  if (!patient) throw new CustomError({ message: 'Patient not found', status: 404 });

  const newReport = req.body.medical_reports_url;
  // The form may send the current report back unchanged.
  if (newReport !== undefined && newReport !== patient.medical_reports_url) {
    await assertOwnReport(newReport, req.user.id);
  }

  const data = await updatePatientInfo(patient.id, req.body);

  if (newReport !== undefined && newReport !== patient.medical_reports_url) {
    await deleteReportFile(patient.medical_reports_url);
  }

  res.status(201).json({
    message: 'Patient Updated Successfully',
    status: 201,
    data,
  });
};
