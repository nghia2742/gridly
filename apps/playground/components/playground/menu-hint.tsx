import { Keys } from "@/components/keys";
import { LineIcon } from "@/components/line-icon";
import type { PlaygroundSettings } from "./settings";

/** A mouse in the line icons' style, with its right button filled. */
function RightClick() {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4 shrink-0 text-link"
    >
      <path fill="currentColor" d="M8 1.8a4.5 4.5 0 0 1 4.5 4.5V7H8z" />
      <path d="M8 1.8a4.5 4.5 0 0 1 4.5 4.5v3.4a4.5 4.5 0 0 1-9 0V6.3A4.5 4.5 0 0 1 8 1.8zM8 1.8V7M3.5 7h9" />
    </svg>
  );
}

/**
 * Says that the menu on a cell exists: nothing else in the table does. A touch screen has no
 * right click, so there it says what a ticked row offers instead. CSS picks between the two.
 */
export function MenuHint({
  settings: { editable, rowActions, selectRows },
}: {
  settings: PlaygroundSettings;
}) {
  // A read-only table has no menu, and nothing to do with a ticked row but copy it.
  if (!editable) return null;
  return (
    <p
      className={`rounded-lg bg-secondary px-3 py-2 text-sm${selectRows ? "" : " pointer-coarse:hidden"}`}
    >
      <span className="flex items-start gap-2 pointer-coarse:hidden">
        <span className="flex h-5 items-center">
          <RightClick />
        </span>
        <span>
          <strong className="font-semibold">Right-click a cell</strong> to{" "}
          {rowActions ? "insert, duplicate or delete rows." : "copy, filter or delete rows."}{" "}
          <span className="text-muted-foreground">
            or press <Keys>Shift + F10</Keys>
          </span>
        </span>
      </span>
      {selectRows ? (
        <span className="hidden items-start gap-2 pointer-coarse:flex">
          <span className="flex h-5 items-center">
            <LineIcon name="checkbox" className="text-link" />
          </span>
          <span>
            <strong className="font-semibold">Tick a row</strong> to{" "}
            {rowActions ? "duplicate or delete it." : "delete it."}
          </span>
        </span>
      ) : null}
    </p>
  );
}
