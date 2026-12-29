import { Badge } from "@/components/ui/badge";
import { STATUS, type RequestStatus } from "@/lib/labels";

const variant = {
  PENDING: "default",
  INPROGRESS: "progress",
  ASSIGNED: "progress",
  COMPLETED: "success",
  REJECTED: "default",
} as const;

// The words carry the meaning. The colour only helps to scan a list.
export default function Status({ status }: { status: RequestStatus }) {
  return <Badge variant={variant[status]}>{STATUS[status]}</Badge>;
}
