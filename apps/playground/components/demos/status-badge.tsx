import { Badge } from "@/components/ui/badge";
import { LineIcon } from "@/components/line-icon";
import { cn } from "@/lib/utils";

export type RowStatus = "active" | "pending" | "paused";

export const rowStatuses: RowStatus[] = ["active", "pending", "paused"];

// Deliberately not the primary blue: a status must not look like a button.
const statusColors: Record<RowStatus, string> = {
  active: "bg-[#d5f0df] text-[#14532d] dark:bg-[#143222] dark:text-[#8fdcb4]",
  pending: "bg-[#fbeabf] text-[#6b3f05] dark:bg-[#3a2b0d] dark:text-[#f2cf7c]",
  paused: "bg-[#e2e5ea] text-[#3b424d] dark:bg-[#2a2f3a] dark:text-[#b4bccb]",
};

export function StatusBadge({ status }: { status: RowStatus }) {
  // An emptied cell, or text that is no status, gets no coloured pill.
  if (!rowStatuses.includes(status)) return <>{status}</>;
  return (
    <Badge className={cn("gap-1.5 text-[13px]", statusColors[status])}>
      <LineIcon name={status} className="size-3.5" />
      {status}
    </Badge>
  );
}
