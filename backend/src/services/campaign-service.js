import prisma from "../config/db.js";

export const getRecentCampaigns = async (orgId) => {
  return prisma.campaigns.findMany({
    where: { org_id: Number(orgId) },
    orderBy: { start_date: "desc" },
  });
};

export const createCampaign = async (data) => {
  return prisma.campaigns.create({ data });
};

export const getCampaignForOrg = async (id, orgId) => {
  return prisma.campaigns.findFirst({ where: { id, org_id: orgId } });
};

export const updateCampaign = async (id, orgId, data) => {
  return prisma.campaigns.update({
    where: { id, org_id: orgId },
    data,
  });
};

export const deleteCampaign = async (id, orgId) => {
  return prisma.campaigns.delete({
    where: { id, org_id: orgId },
  });
};

export const getRecentCampaignsByOrg = (orgId, limit) => {
  return prisma.campaigns.findMany({
    where: { org_id: Number(orgId) },
    orderBy: { start_date: "desc" },
    take: Number(limit),
  });
};

export const getActiveCampaignsByOrg = (orgId, limit = 3) => {
  return prisma.campaigns.findMany({
    where: { org_id: Number(orgId), status: "ACTIVE" },
    orderBy: { start_date: "desc" },
    take: Number(limit),
  });
};
