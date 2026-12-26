import type { ColumnSlot } from "./columnWindow.js";
import type { ColumnLayout, PinSide } from "./layout.js";

/** One cell of the row above the column headers. */
export type HeaderGroupSpan =
  | { kind: "gap"; key: string }
  | {
      kind: "group" | "blank";
      key: string;
      /** Empty above a column without a group. */
      label: string;
      /** Position of its first column among all columns. */
      index: number;
      /** Mounted columns it covers. */
      count: number;
      pinned: PinSide | null;
      /** Distance to the edge its columns are pinned to. */
      offset: number;
      /** Holds the pinned column next to the scrolling ones. */
      pinEdge: boolean;
    };

/**
 * Adjacent columns with the same group share a cell. A pinned column never
 * shares one with a scrolling column, because it stays in place while the other
 * moves; and columns that are not mounted end a cell, which starts again after them.
 */
export function headerGroupSpans(
  slots: readonly ColumnSlot[],
  columns: readonly ColumnLayout[],
  groupOf: (columnId: string) => string | undefined,
): HeaderGroupSpan[] {
  const spans: HeaderGroupSpan[] = [];
  for (const slot of slots) {
    if (slot.kind === "gap") {
      spans.push({ kind: "gap", key: slot.key });
      continue;
    }
    const column = columns[slot.index];
    if (column === undefined) continue;
    const label = groupOf(column.id) ?? "";
    const previous = spans.at(-1);
    if (
      label !== "" &&
      previous?.kind === "group" &&
      previous.label === label &&
      previous.pinned === column.pinned
    ) {
      previous.count += 1;
      // Offsets count from the pinned side: the outermost column has the smallest.
      previous.offset = Math.min(previous.offset, column.offset);
      previous.pinEdge ||= column.pinEdge;
      continue;
    }
    spans.push({
      kind: label === "" ? "blank" : "group",
      key: column.id,
      label,
      index: slot.index,
      count: 1,
      pinned: column.pinned,
      offset: column.offset,
      pinEdge: column.pinEdge,
    });
  }
  return spans;
}
