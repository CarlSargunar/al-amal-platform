import prisma from "../config/db.js";

export const createProsthetic = (org_id, { name, details, quantity }) =>
  prisma.prosthetic_Inventory.create({ data: { name, details, quantity, org_id } });

// The organization is part of the WHERE, so another one's item is simply not found.
export const updateProsthetic = (id, org_id, data) =>
  prisma.prosthetic_Inventory.update({ where: { id, org_id }, data });

export const deleteProsthetic = (id, org_id) =>
  prisma.prosthetic_Inventory.delete({ where: { id, org_id } });

export const getGrantedProstheticsByOrg = async (orgId) => {
  return prisma.prosthetic_Inventory.findMany({
    where: {
      org_id: Number(orgId),
      requests: {
        some: {},
      },
    },
    include: {
      requests: {
        select: {
          patient: {
            select: {
              name: true,
            },
          },
        },
      },
    },
    orderBy: {
      updated_at: "desc",
    },
  });
};

export const getRecentInventoryByOrg = (orgId) => {
  return prisma.prosthetic_Inventory.findMany({
    where: { org_id: Number(orgId) },
    select: {
      id: true,
      name: true,
      details: true,
      is_granted: true,
      quantity: true,
      updated_at: true,
      requests: {
        select: {
          patient: {
            select: {
              name: true,
            },
          },
        },
      },
    },
  });
};
