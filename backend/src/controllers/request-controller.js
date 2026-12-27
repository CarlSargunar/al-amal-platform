import {
  getRecentRequestsByOrg,
  getRecentRequestsAll,
  updateRequestStatus,
} from "../services/request-service.js";
import { parseId, parseLimit } from "../utils/params.js";

export const getRecentRequestsHandler = async (req, res) => {
  const items = await getRecentRequestsByOrg(
    req.user.organization.id,
    parseLimit(req.query.limit, 5)
  );
  res.json(items);
};

export const getRecentRequestsAllHandler = async (req, res) => {
  const { limit, search } = req.query;
  const items = await getRecentRequestsAll(
    parseLimit(limit, 5),
    typeof search === "string" ? search : undefined
  );
  res.json(items);
};

export const updateRequestStatusHandler = async (req, res) => {
  const { status, inventory_id } = req.body;
  const updated = await updateRequestStatus(
    parseId(req.params.id),
    req.user.organization.id,
    status,
    inventory_id
  );
  res.json(updated);
};
