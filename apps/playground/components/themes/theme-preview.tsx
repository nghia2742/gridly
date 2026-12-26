"use client";

import { useEffect, useRef, useState } from "react";
import {
  Grid,
  useGridForm,
  type CellAddress,
  type GridCellSelectionState,
  type GridColumnDef,
} from "@niano/gridly";
import { cn } from "@/lib/utils";
import { paletteOf, previewCss, rowHeightOf, type Mode, type ThemeConfig } from "./theme";

type Member = {
  id: string;
  name: string;
  team: string;
  score: number;
  salary: number;
  remote: boolean;
  city: string;
};

const member = (
  id: string,
  name: string,
  team: string,
  score: number,
  salary: number,
  remote: boolean,
  city: string,
): Member => ({ id, name, team, score, salary, remote, city });

const members = [
  member("m1", "Maya Chen", "Design", 92, 84_000, true, "Hanoi"),
  member("m2", "Jon Bell", "Platform", 77, 67_000, false, "Berlin"),
  member("m3", "Priya Shah", "Data", 53, 72_500, true, "Lagos"),
  member("m4", "Luca Rossi", "Product", 90, 61_200, true, "Lisbon"),
  member("m5", "Noor Haddad", "Design", 66, 58_800, false, "Osaka"),
  member("m6", "Sam Okafor", "Platform", 42, 91_500, true, "Hanoi"),
  member("m7", "Elena Voss", "Data", 79, 52_200, false, "Berlin"),
  member("m8", "Theo Martin", "Product", 88, 70_100, true, "Lagos"),
  member("m9", "Aiko Sato", "Design", 61, 64_900, true, "Lisbon"),
  member("m10", "Omar Reyes", "Data", 73, 80_300, false, "Osaka"),
];

const numberCell = (text: string) => <span className="block truncate text-right">{text}</span>;
const shared = { editable: true, filterable: true };
const columns: GridColumnDef<Member>[] = [
  { ...shared, id: "name", header: "Name", width: 128 },
  {
    ...shared,
    id: "team",
    header: "Team",
    width: 104,
    editor: "select",
    options: ["Design", "Platform", "Data", "Product"],
  },
  {
    ...shared,
    id: "score",
    header: "Score",
    width: 112,
    editor: "number",
    validate: (value) =>
      typeof value === "number" && value >= 0 && value <= 100
        ? null
        : "Score must be a number from 0 to 100",
    cell: ({ value }) => numberCell(String(value)),
  },
  {
    ...shared,
    id: "salary",
    header: "Salary",
    width: 118,
    editor: "number",
    cell: ({ value }) =>
      numberCell(typeof value === "number" ? `$${value.toLocaleString("en-US")}` : String(value)),
  },
  { ...shared, id: "remote", header: "Remote", width: 116, editor: "checkbox" },
  { ...shared, id: "city", header: "City", width: 110 },
];

const getRowId = (row: Member) => row.id;
const pinning = { left: ["name"], right: [] };
const selectedBlock: GridCellSelectionState = [
  { anchorRowId: "m4", anchorColumnId: "team", focusRowId: "m6", focusColumnId: "score" },
];

/** One changed cell and one with an error, as a paste leaves them. */
const edited = members.map((row) => {
  if (row.id === "m1") return { ...row, team: "Product" };
  // The grid keeps invalid text in a number column, for the form to report.
  return row.id === "m3" ? { ...row, score: "n/a" as unknown as number } : row;
});

/** A real grid in one mode, with a cell in every state a theme colors. */
export function ThemePreview({
  theme,
  mode,
  className,
}: {
  theme: ThemeConfig;
  mode: Mode;
  className?: string | undefined;
}) {
  const { data, gridProps } = useGridForm({ initialData: members, columns, getRowId });
  const [activeCell, setActiveCell] = useState<CellAddress | null>({
    rowId: "m2",
    columnId: "team",
  });
  const [cellSelection, setCellSelection] = useState<GridCellSelectionState>([]);
  const step = useRef<"new" | "edited" | "ready">("new");
  const colors = paletteOf(theme, mode);
  const name = `theme-preview-${mode}`;

  useEffect(() => {
    if (step.current !== "new") return;
    step.current = "edited";
    gridProps.onDataChange(edited);
  }, [gridProps]);

  // The grid clears the selection after its data changes, so the selection comes a task later.
  useEffect(() => {
    if (step.current !== "edited" || data === members) return;
    const timer = setTimeout(() => {
      step.current = "ready";
      setCellSelection(selectedBlock);
    });
    return () => clearTimeout(timer);
  }, [data]);

  return (
    <div
      data-gridly-theme={mode}
      style={{ background: colors.bg }}
      className={cn("min-w-0 rounded-lg border px-3 pt-2 pb-3", className)}
    >
      <style>{previewCss(theme, mode, `.${name}`)}</style>
      <p className="mb-1.5 text-[0.8125rem]" style={{ color: colors.muted }}>
        {mode === "light" ? "Light" : "Dark"}
      </p>
      <Grid<Member>
        {...gridProps}
        className={name}
        aria-label={`Preview, ${mode}`}
        height={336}
        rowHeight={rowHeightOf(theme)}
        defaultColumnPinning={pinning}
        activeCell={activeCell}
        onActiveCellChange={setActiveCell}
        cellSelection={cellSelection}
        onCellSelectionChange={setCellSelection}
      />
    </div>
  );
}
