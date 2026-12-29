"use client";

import { createContext, useContext } from "react";
import { LIMBS, type RequestStatus } from "./labels";

export type MyOrganization = {
  id: number;
  name: string;
  type: string;
  approval: "PENDING" | "APPROVED" | "REJECTED";
};
export type OrgRequest = {
  id: number;
  status: RequestStatus;
  created_at: string;
  patient: {
    name: string;
    age: number;
    city: string;
    disability_type: string;
    disability_percentage: number;
  };
};
export type StockItem = {
  id: number;
  name: string;
  details: Record<string, string> | null;
  quantity: number;
  updated_at: string;
};

const DETAILS: Record<string, string> = { size: "المقاس", color: "اللون", material: "المادة" };
export const describeItem = (item: Pick<StockItem, "details">) =>
  Object.entries(item.details ?? {})
    .map(([key, value]) => `${DETAILS[key] ?? key}: ${value}`)
    .join("، ") || "بدون تفاصيل";
export const limb = (type: string) => LIMBS[type] ?? type;

export const OrganizationContext = createContext<MyOrganization | null>(null);
export const useOrganization = () => {
  const organization = useContext(OrganizationContext);
  if (!organization) throw new Error("useOrganization needs the dashboard layout");
  return organization;
};
