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
  generatePresignedUrl,
  getSignedUrlForFile,
} from "../services/s3-service.js";
import { CustomError } from "../middlewares/error.js";
import { parseId, parseLimit } from "../utils/params.js";
import { isOwnStorageKey } from "../utils/storage-key.js";

export const getCampaignUploadUrl = async (req, res) => {
  try {
    const { filename, contentType } = req.body;
    if (!filename || !contentType)
      return res
        .status(400)
        .json({ message: "Filename and contentType required" });

    const { url, key } = await generatePresignedUrl(
      req.user.id,
      filename,
      contentType
    );
    res.json({ url, key });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to generate upload URL" });
  }
};

export const getRecentCampaignsHandler = async (req, res) => {
  try {
    const { id } = req.params;
    const { limit } = req.query;
    const items = await getRecentCampaignsByOrg(id, parseLimit(limit, 5));
    res.json(items);
  } catch (err) {
    console.error("getRecentCampaignsHandler error:", err);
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
    console.error("Error fetching active campaigns:", err);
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
    console.error("❌ Error fetching campaigns:", err);
    res.status(500).json({ message: "خطأ في جلب الحملات" });
  }
};

const assertOwnImage = (image, userId) => {
  if (!isOwnStorageKey(image, "organizations", userId)) {
    throw new CustomError({ message: "Invalid image", status: 400 });
  }
};

export const createCampaignHandler = async (req, res) => {
  const { image } = req.body;
  if (image) assertOwnImage(image, req.user.id);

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
  if (image && image !== campaign.image) assertOwnImage(image, req.user.id);

  res.json(await updateCampaign(id, orgId, req.body));
};

export const deleteCampaignHandler = async (req, res) => {
  await deleteCampaign(parseId(req.params.id), req.user.organization.id);
  res.json({ message: "Deleted successfully" });
};
