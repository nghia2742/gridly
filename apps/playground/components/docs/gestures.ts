/** What the live checklists of the docs and the playground need to know about a gesture. */

import type { GridCellSelectionState } from "@niano/gridly";

type KeyPress = {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
};

/** The grid shortcut a key press stands for, or null. Matches the grid's own rules. */
export function shortcutOf(event: KeyPress): "undo" | "redo" | "copy" | "cut" | null {
  if (!event.ctrlKey && !event.metaKey) return null;
  const key = event.key.toLowerCase();
  if (key === "z" && !event.altKey) return event.shiftKey ? "redo" : "undo";
  if (event.shiftKey) return null;
  if (key === "y" && !event.altKey) return "redo";
  return key === "c" ? "copy" : key === "x" ? "cut" : null;
}

/** The toolbar or menu button of the grid that a click landed on: "undo", "redo", "discard". */
export function toolOf(target: EventTarget): string | null {
  const button = (target as Element).closest("[data-gridly-tool], [role='menuitem']");
  if (button?.textContent === "Discard changes") return "discard";
  return button?.getAttribute("data-gridly-tool") ?? null;
}

/** Whether any field of any row differs: a paste of the same values changes nothing. */
export function rowsDiffer<Row extends object>(before: readonly Row[], after: readonly Row[]) {
  return after.some((row, index) =>
    (Object.keys(row) as Array<keyof Row>).some(
      (field) => !Object.is(row[field], before[index]?.[field]),
    ),
  );
}

/** Whether the selection covers more than one cell. */
export const isRange = (selection: GridCellSelectionState) =>
  selection.some(
    (range) =>
      range.operation !== "exclude" &&
      (range.anchorRowId !== range.focusRowId || range.anchorColumnId !== range.focusColumnId),
  );

/** `done` with `task` ticked, unless the task it follows, `after`, is still open. */
export function withTask<Task extends string>(
  done: ReadonlySet<Task>,
  task: Task,
  after?: Task,
): ReadonlySet<Task> {
  if (done.has(task) || (after !== undefined && !done.has(after))) return done;
  return new Set(done).add(task);
}
