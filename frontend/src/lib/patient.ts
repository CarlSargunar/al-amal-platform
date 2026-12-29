import type { RequestStatus } from "./labels";

export type PatientRequest = {
  name: string;
  status: RequestStatus;
  created_at: string;
  disability_type: string;
  gender: "MALE" | "FEMALE";
  age: number;
  city: string;
  Phone: string;
  disability_percentage: number;
};

// The person can change the details only while no organization is working on them.
export const canEdit = (status: RequestStatus) => status === "PENDING" || status === "REJECTED";
