import { Router } from "express";
import {
  createOrgHandler,
  getUploadUrl,
  getOrgByIdHandler,
  getOrgByUserHandler,
  getOrgDocumentsHandler,
} from "../controllers/organization-controller.js";
import {
  requireOwnOrganizationProfile,
  requireRole,
  requireSelf,
} from "../middlewares/authorize.js";

import { validate } from "../middlewares/validate.js";
import { documentUploadSchema } from "../validation/upload.js";

const router = Router();

// Both run before the organization profile exists, so they only check the role.
router.post("/upload-url", requireRole("ORGANIZATION"), validate(documentUploadSchema), getUploadUrl);
router.post("/", requireRole("ORGANIZATION"), createOrgHandler);
router.get("/by-user/:userId", requireSelf("userId"), getOrgByUserHandler);

router.get("/:id", requireOwnOrganizationProfile("id"), getOrgByIdHandler);
router.get("/:id/documents", requireOwnOrganizationProfile("id"), getOrgDocumentsHandler);

export default router;
