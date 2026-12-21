import { useRef } from "react";
import type { GridEditorContext } from "@niano/gridly";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type EditorProps = Pick<GridEditorContext, "value" | "commit" | "cancel"> & {
  /** Accessible name of the control. */
  label: string;
};

/**
 * Opens its menu right away, so every way of closing it ends the edit: choosing an
 * option commits, while Escape or clicking elsewhere cancels.
 */
export function SelectEditor({
  value,
  commit,
  cancel,
  label,
  options,
}: EditorProps & { options: readonly string[] }) {
  return (
    <Select
      defaultOpen
      value={typeof value === "string" ? value : ""}
      onValueChange={(next) => {
        if (typeof next === "string") commit(next);
      }}
      onOpenChange={(open) => {
        if (!open) cancel();
      }}
    >
      <SelectTrigger aria-label={label} className="h-full! w-full rounded-none!" size="sm">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option} value={option}>
            {option}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Native date input. Enter or leaving the cell commits, Escape cancels. */
export function DateEditor({ value, commit, cancel, label }: EditorProps) {
  const closed = useRef(false);
  return (
    <input
      type="date"
      aria-label={label}
      autoFocus
      defaultValue={String(value ?? "")}
      className="h-full w-full bg-(--gridly-color-control-bg) px-2 text-sm outline-2 -outline-offset-2 outline-[var(--gridly-focus-ring-color)]"
      onKeyDown={(event) => {
        if (event.key === "Enter") commit(event.currentTarget.value);
        if (event.key === "Escape") {
          closed.current = true;
          cancel();
        }
      }}
      onBlur={(event) => {
        if (closed.current) return;
        // An incomplete date reads as empty; leaving it behind changes nothing.
        if (event.currentTarget.value === "") cancel();
        else commit(event.currentTarget.value);
      }}
    />
  );
}

/** Commits as soon as it is toggled. Yes and No stay text, so they paste and export as they read. */
export function CheckboxEditor({ value, commit, cancel, label }: EditorProps) {
  return (
    <label className="flex h-full w-full items-center gap-2 bg-(--gridly-color-control-bg) px-2.5 text-sm outline-2 -outline-offset-2 outline-[var(--gridly-focus-ring-color)]">
      <input
        type="checkbox"
        aria-label={label}
        autoFocus
        defaultChecked={value === "Yes"}
        onChange={(event) => commit(event.currentTarget.checked ? "Yes" : "No")}
        onKeyDown={(event) => {
          if (event.key === "Escape" || event.key === "Enter") cancel();
        }}
        onBlur={cancel}
      />
      {value === "Yes" ? "Yes" : "No"}
    </label>
  );
}
