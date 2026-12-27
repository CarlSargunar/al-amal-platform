import express from  'express';
import  {AddPatient, EditRequestDetails, GetAllProsthetic, GetRequestDetails, getUploadUrl } from '../controllers/PatientController.js';
import { patientSchema, patientUpdateSchema, patientUploadSchema } from '../validation/PatientValidator.js';
import { validate } from '../middlewares/validate.js';
import { requireRole } from '../middlewares/authorize.js';


const router= express.Router();
const patientOnly = requireRole('PATIENT');

// Public: a fixed list of prosthetic types, no user data.
router.get('/prosthetic' , GetAllProsthetic);

router.post("/upload-patient-files", patientOnly, validate(patientUploadSchema), getUploadUrl);
router.post('/register', patientOnly, validate(patientSchema),AddPatient );

router.get('/requestDetails', patientOnly, GetRequestDetails);
router.put('/requestDetails', patientOnly, validate(patientUpdateSchema), EditRequestDetails);


export default router;
