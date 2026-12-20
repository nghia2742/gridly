import { Badge } from "@/components/ui/badge";
import { LineIcon } from "@/components/line-icon";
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
  return (
    <Badge className={cn("gap-1.5 text-[13px]", statusColors[status])}>
      <LineIcon name={status} className="size-3.5" />
      {status}
    </Badge>
  );
}
