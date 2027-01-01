"use client";

import { useState } from "react";
import {
  Grid,
  type CellAddress,
  type GridCellSelectionState,
  type GridColumnDef,
  type GridColumnFiltersState,
  type GridSortingState,
} from "@niano/gridly";
import { SelectEditor } from "@/components/demos/cell-editors";
import { LineIcon } from "@/components/line-icon";
import { GridInspector } from "@/components/demos/grid-inspector";
import { rowStatuses, StatusBadge, type RowStatus } from "@/components/demos/status-badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Member = {
  id: string;
  name: string;
  team: string;
  score: number;
  status: RowStatus;
};

const initialMembers: Member[] = [
  { id: "m1", name: "Maya Chen", team: "Design systems", score: 92, status: "active" },
  { id: "m2", name: "Jon Bell", team: "Platform", score: 78, status: "pending" },
  { id: "m3", name: "Priya Shah", team: "Data", score: 88, status: "active" },
  { id: "m4", name: "Luca Rossi", team: "Platform", score: 64, status: "paused" },
  { id: "m5", name: "Noor Haddad", team: "Product", score: 81, status: "active" },
  { id: "m6", name: "Sam Okafor", team: "Design systems", score: 73, status: "pending" },
  { id: "m7", name: "Elena Voss", team: "Data", score: 95, status: "active" },
  { id: "m8", name: "Theo Martin", team: "Product", score: 69, status: "paused" },
  { id: "m9", name: "Aiko Sato", team: "Platform", score: 84, status: "active" },
  { id: "m10", name: "Omar Reyes", team: "Data", score: 77, status: "pending" },
];

const memberColumns: GridColumnDef<Member>[] = [
  {
    id: "name",
    accessorKey: "name",
    header: "Name",
    icon: <LineIcon name="person" />,
    editable: true,
    filterable: true,
    validate: (value) =>
      typeof value === "string" && value.trim().length >= 2
        ? null
        : "Name must be at least 2 characters",
  },
  {
    id: "team",
    accessorKey: "team",
    header: "Team",
    icon: <LineIcon name="team" />,
    editable: true,
    filterable: true,
  },
  {
    id: "score",
    accessorKey: "score",
    header: "Score",
    icon: <LineIcon name="score" />,
    width: 140,
    editable: true,
    editor: "number",
    cell: ({ value }) => <span className="block text-right tabular-nums">{String(value ?? "")}</span>,
  },
  {
    id: "status",
    accessorKey: "status",
    header: "Status",
    icon: <LineIcon name="status" />,
    width: 165,
    editable: true,
    validate: (value) =>
      rowStatuses.includes(value as RowStatus) ? null : "Choose active, pending or paused",
    cell: ({ value }) => <StatusBadge status={value as RowStatus} />,
    renderEditor: (editor) => (
      <SelectEditor {...editor} label="Status editor" options={rowStatuses} />
    ),
  },
];

type ColorMode = "page" | "light" | "dark";

const COLOR_MODES: Array<[ColorMode, string]> = [
  ["page", "Follow page"],
  ["light", "Light"],
  ["dark", "Dark"],
];

export function DirectoryGridDemo({
  defaultCustomTheme = false,
  showThemeToggle = false,
  showModeToggle = false,
  showInspector = false,
  toolbar = false,
  className,
}: {
  defaultCustomTheme?: boolean;
  showThemeToggle?: boolean;
  /** Adds Page, Light and Dark buttons that force the palette of this grid only. */
  showModeToggle?: boolean;
  showInspector?: boolean;
  /** The grid's own bar with Undo, Discard and Save. */
  toolbar?: boolean;
  className?: string;
}) {
  const [rows, setRows] = useState<Member[]>(initialMembers);
  const [customTheme, setCustomTheme] = useState(defaultCustomTheme);
  const [mode, setMode] = useState<ColorMode>("page");
  const [sorting, setSorting] = useState<GridSortingState>([]);
  const [columnFilters, setColumnFilters] = useState<GridColumnFiltersState>([]);
  const [activeCell, setActiveCell] = useState<CellAddress | null>(null);
  const [cellSelection, setCellSelection] = useState<GridCellSelectionState>([]);

  const resetDemo = () => {
    setRows(initialMembers);
    setSorting([]);
    setColumnFilters([]);
    setActiveCell(null);
    setCellSelection([]);
  };

  const themeToggle = showThemeToggle ? (
    <Button
      type="button"
      variant="secondary"
      aria-pressed={customTheme}
      onClick={() => setCustomTheme((active) => !active)}
    >
      <LineIcon name="theme" />
      {customTheme ? "Use default theme" : "Use custom theme"}
    </Button>
  ) : null;

  const modeToggle = showModeToggle ? (
    <div role="group" aria-label="Color mode of the grid" className="flex gap-1">
      {COLOR_MODES.map(([value, label]) => (
        <Button
          key={value}
          type="button"
          variant="secondary"
          aria-pressed={mode === value}
          className={cn(mode === value && "ring-2 ring-ring")}
          onClick={() => setMode(value)}
        >
          {label}
        </Button>
      ))}
    </div>
  ) : null;

  const forced = mode === "page" ? undefined : mode;
  const grid = (
    <div
      data-ui
      data-gridly-theme={forced}
      className={cn(
        "site-ui-fragment min-w-0 p-2",
        forced ? "bg-(--gridly-color-bg)" : "bg-background",
        className,
      )}
    >
      <Grid<Member>
        data={rows}
        columns={memberColumns}
        getRowId={(row) => row.id}
        aria-label="Member directory"
        className={cn(
          "demo-grid",
          customTheme && "demo-grid--custom",
          forced && `demo-grid--${forced}`,
        )}
        activeCell={activeCell}
        onActiveCellChange={setActiveCell}
        cellSelection={cellSelection}
        onCellSelectionChange={setCellSelection}
        sorting={sorting}
        onSortingChange={setSorting}
        columnFilters={columnFilters}
        onColumnFiltersChange={setColumnFilters}
        {...(toolbar ? { onSubmit: ({ data }) => setRows(data) } : { actions: false })}
      />
    </div>
  );

  if (!showInspector) {
    return (
      <div className="flex min-w-0 flex-col gap-3">
        {showThemeToggle || showModeToggle ? (
          <div className="flex flex-wrap justify-end gap-2">
            {modeToggle}
            {themeToggle}
          </div>
        ) : null}
        {grid}
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex flex-wrap justify-end gap-2">
        {modeToggle}
        {themeToggle}
        <Button type="button" variant="secondary" onClick={resetDemo}>
          <LineIcon name="undo" />
          Reset demo
        </Button>
      </div>
      {grid}
      <GridInspector
        activeCell={activeCell}
        cellSelection={cellSelection}
        sorting={sorting}
        columnFilters={columnFilters}
        rowCount={rows.length}
      />
    </div>
  );
}
