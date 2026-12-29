import prisma from "../config/db.js";
import { CustomError } from "../middlewares/error.js";

// Only what the organization screens show. No phone number, medical report or user id.
const requestFields = {
  id: true,
  status: true,
  created_at: true,
  patient: {
    select: {
      name: true,
      age: true,
      city: true,
      disability_type: true,
      disability_percentage: true,
    },
  },
};

export const getRecentRequestsByOrg = (orgId, limit) => {
  return prisma.request.findMany({
    where: { organization_id: orgId },
    orderBy: { created_at: "desc" },
    take: limit,
    select: requestFields,
  });
};

export const getRecentRequestsAll = (limit, search) => {
  return prisma.request.findMany({
    where: {
      status: "PENDING",
      organization_id: null,
      ...(search
        ? {
            OR: [
              { patient: { name: { contains: search, mode: "insensitive" } } },
              { patient: { city: { contains: search, mode: "insensitive" } } },
            ],
          }
        : {}),
    },
    orderBy: { created_at: "desc" },
    take: limit,
    select: requestFields,
  });
};

const notFound = () => new CustomError({ message: "Not found", status: 404 });
const outOfStock = () => new CustomError({ message: "هذا الطرف غير متوفر في المخزون", status: 409 });

// An organization can claim an unassigned pending request, and can only change
// requests it has already claimed. The ownership check is part of the UPDATE, so
// two organizations can't both claim the same request.
export const updateRequestStatus = async (id, orgId, status, inventoryId) => {
  return prisma.$transaction(async (tx) => {
    if (status === "INPROGRESS" && inventoryId == null) {
      const claimed = await tx.request.updateMany({
        where: { id, status: "PENDING", organization_id: null },
        data: { status, organization_id: orgId },
      });
      if (claimed.count === 1) {
        return tx.request.findUnique({ where: { id }, select: requestFields });
      }
    }

    // Once an item has been given, the request can't change any more. Otherwise a
    // second click would give, and count, a second item.
    const updated = await tx.request.updateMany({
      where: { id, organization_id: orgId, inventory_id: null },
      data: {
        status,
        ...(inventoryId != null ? { inventory_id: inventoryId } : {}),
        // Back to pending means the organization releases the request.
        ...(status === "PENDING" ? { organization_id: null } : {}),
      },
    });
    if (updated.count === 0) throw notFound();

    if (inventoryId != null) {
      const taken = await tx.prosthetic_Inventory.updateMany({
        where: { id: inventoryId, org_id: orgId, quantity: { gt: 0 } },
        data: { quantity: { decrement: 1 }, is_granted: true },
      });
      // Throwing undoes the request update as well.
      if (taken.count === 0) {
        const own = await tx.prosthetic_Inventory.count({ where: { id: inventoryId, org_id: orgId } });
        throw own ? outOfStock() : notFound();
      }
    }

    return tx.request.findUnique({ where: { id }, select: requestFields });
  });
};
