import { STATUS, type RequestStatus } from "@/lib/labels";

const colour: Record<RequestStatus, string> = {
  PENDING: "text-navy",
  INPROGRESS: "text-blue",
  ASSIGNED: "text-blue",
  COMPLETED: "text-green",
  REJECTED: "text-navy",
};

// The words carry the meaning. The colour only helps to scan a list.
export default function Status({ status }: { status: RequestStatus }) {
  return <span className={`font-semibold ${colour[status]}`}>{STATUS[status]}</span>;
}
