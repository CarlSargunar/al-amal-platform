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

const router = Router();

router.post("/create", requireOrganization, createProstheticHandler);
router.post("/delete", requireOrganization, deleteProstheticHandler);
router.post("/update", requireOrganization, updateProstheticHandler);
router.get("/organization/:id/granted", requireOwnOrganization("id"), getGrantedProstheticsHandler);
router.get("/:id/recent/inventory", requireOwnOrganization("id"), getRecentInventoryHandler);

export default router;
