import type { Stage } from "@/components/Footprints";

export const LIMBS: Record<string, string> = {
  RIGHT_ARM: "الذراع اليمنى",
  LEFT_ARM: "الذراع اليسرى",
  RIGHT_HAND: "اليد اليمنى",
  LEFT_HAND: "اليد اليسرى",
  RIGHT_LEG: "الساق اليمنى",
  LEFT_LEG: "الساق اليسرى",
  RIGHT_FOOT: "القدم اليمنى",
  LEFT_FOOT: "القدم اليسرى",
};
export const GENDERS = { MALE: "ذكر", FEMALE: "أنثى" };
export const CITIES = ["شمال غزة", "غزة", "دير البلح", "خان يونس", "رفح"];
export const ORG_TYPES: Record<string, string> = {
  hospital: "مستشفى",
  charity: "جمعية خيرية",
  clinic: "مركز طبي",
};

export type RequestStatus = "PENDING" | "INPROGRESS" | "ASSIGNED" | "COMPLETED" | "REJECTED";
export const STATUS: Record<RequestStatus, string> = {
  PENDING: "بانتظار مؤسسة",
  INPROGRESS: "قيد المراجعة",
  ASSIGNED: "خُصص له طرف",
  COMPLETED: "اكتمل",
  REJECTED: "لم يُقبل",
};

const text = (n: number) => n.toLocaleString("en-US");
export const money = (dollars: number) => `${text(dollars)} دولار`;
export const date = (value: string) =>
  new Date(value).toLocaleDateString("ar-PS-u-nu-latn", { day: "numeric", month: "long", year: "numeric" });

export const stagesUntil = (current: number): Stage[] =>
  [0, 1, 2, 3].map((i) => (i < current ? "done" : i === current ? "now" : "later"));
