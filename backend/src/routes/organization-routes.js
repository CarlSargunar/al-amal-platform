import { Router } from "express";
import {
  createOrgHandler,
  getUploadUrl,
  getOrgByIdHandler,
  getOrgByUserHandler,
  getOrgDocumentsHandler,
} from "../controllers/organization-controller.js";
import {
  requireOwnOrganization,
  requireRole,
  requireSelf,
} from "../middlewares/authorize.js";

const router = Router();

// Both run before the organization profile exists, so they only check the role.
router.post("/upload-url", requireRole("ORGANIZATION"), getUploadUrl);
router.post("/", requireRole("ORGANIZATION"), createOrgHandler);
router.get("/by-user/:userId", requireSelf("userId"), getOrgByUserHandler);

router.get("/:id", requireOwnOrganization("id"), getOrgByIdHandler);
router.get("/:id/documents", requireOwnOrganization("id"), getOrgDocumentsHandler);

export default router;
