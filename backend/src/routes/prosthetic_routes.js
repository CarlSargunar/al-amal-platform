import { Router } from "express";
import {
  createProstheticHandler,
  deleteProstheticHandler,
  updateProstheticHandler,
  getGrantedProstheticsHandler,
  getRecentInventoryHandler,
} from "../controllers/prosthetic-controller.js";
import {
  requireOrganization,
  requireOwnOrganization,
} from "../middlewares/authorize.js";

import { validate } from "../middlewares/validate.js";
import {
  prostheticCreateSchema,
  prostheticDeleteSchema,
  prostheticUpdateSchema,
} from "../validation/prosthetic.js";

const router = Router();

router.post("/create", requireOrganization, validate(prostheticCreateSchema), createProstheticHandler);
router.post("/delete", requireOrganization, validate(prostheticDeleteSchema), deleteProstheticHandler);
router.post("/update", requireOrganization, validate(prostheticUpdateSchema), updateProstheticHandler);
router.get("/organization/:id/granted", requireOwnOrganization("id"), getGrantedProstheticsHandler);
router.get("/:id/recent/inventory", requireOwnOrganization("id"), getRecentInventoryHandler);

export default router;
