import type { GridEditorContext } from "@gridly/react";
import { rowStatuses } from "@/components/demos/status-badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

/**
 * Opens its menu right away, so every way of closing it ends the edit: choosing a
 * status commits, while Escape or clicking elsewhere cancels.
 */
export function StatusEditor({
  value,
  commit,
  cancel,
}: Pick<GridEditorContext, "value" | "commit" | "cancel">) {
  return (
    <Select
      defaultOpen
      value={typeof value === "string" ? value : "active"}
      onValueChange={(next) => {
        if (typeof next === "string") commit(next);
      }}
      onOpenChange={(open) => {
        if (!open) cancel();
      }}
    >
      <SelectTrigger aria-label="Status editor" className="w-full" size="sm">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {rowStatuses.map((status) => (
          <SelectItem key={status} value={status}>
            {status}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
