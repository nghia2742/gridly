import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type RowStatus = "active" | "pending" | "paused";

export const rowStatuses: RowStatus[] = ["active", "pending", "paused"];

// Deliberately not the primary blue: a status must not look like a button.
const statusColors: Record<RowStatus, string> = {
  active: "bg-[#d5f0df] text-[#14532d]",
  pending: "bg-[#fbeabf] text-[#6b3f05]",
  paused: "bg-[#e2e5ea] text-[#3b424d]",
};

export function StatusBadge({ status }: { status: RowStatus }) {
  return <Badge className={cn("text-[13px]", statusColors[status])}>{status}</Badge>;
}
