import { logError } from '../utils/log.js';
import {
  createProsthetic,
  deleteProsthetic,
  updateProsthetic,
  getGrantedProstheticsByOrg,
  getRecentInventoryByOrg,
} from "../services/prosthetic-service.js";

export const createProstheticHandler = async (req, res) => {
  res.status(201).json(await createProsthetic(req.user.organization.id, req.body));
};

export const updateProstheticHandler = async (req, res) => {
  const { id, ...changes } = req.body;
  res.json(await updateProsthetic(id, req.user.organization.id, changes));
};

export const deleteProstheticHandler = async (req, res) => {
  await deleteProsthetic(req.body.id, req.user.organization.id);
  res.json({ message: "Deleted successfully" });
};

export const getGrantedProstheticsHandler = async (req, res) => {
  try {
    const { id } = req.params;
    const prosthetics = await getGrantedProstheticsByOrg(id);
    res.status(200).json(prosthetics);
  } catch (err) {
    logError('prosthetic-controller', err);
    res.status(500).json({ message: "Failed to fetch granted prosthetics" });
  }
};

export const getRecentInventoryHandler = async (req, res) => {
  try {
    const { id } = req.params;
    const items = await getRecentInventoryByOrg(id);
    res.json(items);
  } catch (err) {
    logError('getRecentInventoryHandler error', err);
    res.status(500).json({ message: "Internal server error" });
  }
};
