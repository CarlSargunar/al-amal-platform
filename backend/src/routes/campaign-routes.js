import { Router } from "express";
import {
  getCampaignsHandler,
  createCampaignHandler,
  updateCampaignHandler,
  deleteCampaignHandler,
  getRecentCampaignsHandler,
  getActiveCampaignsHandler,
} from "../controllers/campaign-controller.js";
import { getCampaignUploadUrl } from "../controllers/campaign-controller.js";
import {
  requireOrganization,
  requireOwnOrganization,
} from "../middlewares/authorize.js";
import { validate } from "../middlewares/validate.js";
import {
  campaignCreateSchema,
  campaignUpdateSchema,
} from "../validation/campaign.js";

import { imageUploadSchema } from "../validation/upload.js";

const router = Router();
router.post("/upload-url", requireOrganization, validate(imageUploadSchema), getCampaignUploadUrl);

router.get("/:orgId", requireOwnOrganization("orgId"), getCampaignsHandler);
router.get("/:id/recent/campaigns", requireOwnOrganization("id"), getRecentCampaignsHandler);
router.get("/:id/active/campaigns", requireOwnOrganization("id"), getActiveCampaignsHandler);
router.post("/", requireOrganization, validate(campaignCreateSchema), createCampaignHandler);
router.put("/:id", requireOrganization, validate(campaignUpdateSchema), updateCampaignHandler);
router.delete("/:id", requireOrganization, deleteCampaignHandler);

export default router;
