import { Router } from "express";
import {
  getRecentRequestsAllHandler,
  getRecentRequestsHandler,
  updateRequestStatusHandler,
} from "../controllers/request-controller.js";
import {
  requireOrganization,
  requireOwnOrganization,
} from "../middlewares/authorize.js";
import { validate } from "../middlewares/validate.js";
import { requestStatusSchema } from "../validation/request.js";

const router = Router();

router.get("/recent", requireOrganization, getRecentRequestsAllHandler);
// Here :id is the organization; in /:id/status it is the request.
router.get("/:id/recent", requireOwnOrganization("id"), getRecentRequestsHandler);
router.put("/:id/status", requireOrganization, validate(requestStatusSchema), updateRequestStatusHandler);

export default router;
