import { logError } from '../utils/log.js';
import {
  getRecentCampaigns,
  getCampaignForOrg,
  createCampaign,
  updateCampaign,
  deleteCampaign,
  getRecentCampaignsByOrg,
  getActiveCampaignsByOrg,
} from "../services/campaign-service.js";

import {
  assertUploadedFile,
  createUploadUrl,
  getSignedUrlForFile,
  IMAGE_TYPES,
} from "../services/s3-service.js";
import { CustomError } from "../middlewares/error.js";
import { parseId, parseLimit } from "../utils/params.js";
import { isOwnStorageKey } from "../utils/storage-key.js";

export const getCampaignUploadUrl = async (req, res) => {
  res.json(await createUploadUrl("organizations", req.user.id, req.body));
};

export const getRecentCampaignsHandler = async (req, res) => {
  try {
    const { id } = req.params;
    const { limit } = req.query;
    const items = await getRecentCampaignsByOrg(id, parseLimit(limit, 5));
    res.json(items);
  } catch (err) {
    logError('getRecentCampaignsHandler error', err);
    res.status(500).json({ message: "Internal server error" });
  }
};

export async function getActiveCampaignsHandler(req, res) {
  try {
    const orgId = req.params.id;
    const limit = parseLimit(req.query.limit, 3);

    const campaigns = await getActiveCampaignsByOrg(orgId, limit);

    const withUrls = await Promise.all(
      campaigns.map(async (c) => ({
        ...c,
        imageUrl: c.image ? await getSignedUrlForFile(c.image) : null,
      }))
    );

    res.json(withUrls);
  } catch (err) {
    logError('Error fetching active campaigns', err);
    res.status(500).json({ message: "خطأ في استرجاع الحملات" });
  }
}
export const getCampaignsHandler = async (req, res) => {
  try {
    const orgId = req.params.orgId;
    const campaigns = await getRecentCampaigns(orgId);

    const campaignsWithUrls = await Promise.all(
      campaigns.map(async (c) => ({
        ...c,
        imageUrl: c.image ? await getSignedUrlForFile(c.image) : null,
      }))
    );

    res.json(campaignsWithUrls);
  } catch (err) {
    logError('Error fetching campaigns', err);
    res.status(500).json({ message: "خطأ في جلب الحملات" });
  }
};

const assertOwnImage = async (image, userId) => {
  if (!isOwnStorageKey(image, "organizations", userId)) {
    throw new CustomError({ message: "Invalid image", status: 400 });
  }
  await assertUploadedFile(image, IMAGE_TYPES);
};

export const createCampaignHandler = async (req, res) => {
  const { image } = req.body;
  if (image) await assertOwnImage(image, req.user.id);

  const newCampaign = await createCampaign({
    ...req.body,
    org_id: req.user.organization.id,
    collected_amount: 0,
  });
  res.status(201).json(newCampaign);
};

export const updateCampaignHandler = async (req, res) => {
  const id = parseId(req.params.id);
  const orgId = req.user.organization.id;

  const campaign = await getCampaignForOrg(id, orgId);
  if (!campaign) return res.status(404).json({ message: "Campaign not found" });

  // The edit form sends the current key back when the image hasn't changed.
  const { image } = req.body;
  if (image && image !== campaign.image) await assertOwnImage(image, req.user.id);

  res.json(await updateCampaign(id, orgId, req.body));
};

export const deleteCampaignHandler = async (req, res) => {
  await deleteCampaign(parseId(req.params.id), req.user.organization.id);
  res.json({ message: "Deleted successfully" });
};
