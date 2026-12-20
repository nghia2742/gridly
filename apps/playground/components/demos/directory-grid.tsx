"use client";

import { useState } from "react";
import {
  Grid,
  type CellAddress,
  type GridCellSelectionState,
  type GridColumnDef,
  type GridColumnFiltersState,
  type GridSortingState,
} from "@gridly/react";
import { GridInspector } from "@/components/demos/grid-inspector";
import { rowStatuses, StatusBadge, type RowStatus } from "@/components/demos/status-badge";
import { StatusEditor } from "@/components/demos/status-editor";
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
];

const memberColumns: GridColumnDef<Member>[] = [
  {
    id: "name",
    accessorKey: "name",
    header: "Name",
    editable: true,
    filterable: true,
    validate: (value) =>
      typeof value === "string" && value.trim().length >= 2
        ? null
        : "Name must be at least 2 characters",
  },
  { id: "team", accessorKey: "team", header: "Team", editable: true, filterable: true },
  { id: "score", accessorKey: "score", header: "Score", editable: true, editor: "number" },
  {
    id: "status",
    accessorKey: "status",
    header: "Status",
    editable: true,
    validate: (value) =>
      rowStatuses.includes(value as RowStatus) ? null : "Choose active, pending or paused",
    cell: ({ value }) => <StatusBadge status={value as RowStatus} />,
    renderEditor: ({ value, commit, cancel }) => (
      <StatusEditor value={value} commit={commit} cancel={cancel} />
    ),
  },
];

export function DirectoryGridDemo({
  defaultCustomTheme = false,
  showThemeToggle = false,
  showInspector = false,
  className,
}: {
  defaultCustomTheme?: boolean;
  showThemeToggle?: boolean;
  showInspector?: boolean;
  className?: string;
}) {
  const [rows, setRows] = useState<Member[]>(initialMembers);
  const [customTheme, setCustomTheme] = useState(defaultCustomTheme);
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
      className={showInspector ? "bg-card hover:bg-background" : undefined}
      aria-pressed={customTheme}
      onClick={() => setCustomTheme((active) => !active)}
    >
      {customTheme ? "Use default theme" : "Use custom theme"}
    </Button>
  ) : null;

  const grid = (
    <div data-ui className={cn("site-ui-fragment min-w-0 bg-background p-2", className)}>
      <Grid<Member>
        data={rows}
        columns={memberColumns}
        getRowId={(row) => row.id}
        className={customTheme ? "demo-grid demo-grid--custom" : "demo-grid"}
        activeCell={activeCell}
        onActiveCellChange={setActiveCell}
        cellSelection={cellSelection}
        onCellSelectionChange={setCellSelection}
        sorting={sorting}
        onSortingChange={setSorting}
        columnFilters={columnFilters}
        onColumnFiltersChange={setColumnFilters}
        onDataChange={setRows}
      />
    </div>
  );

  if (!showInspector) {
    return (
      <div className="flex min-w-0 flex-col gap-3">
        {showThemeToggle ? <div className="flex justify-end">{themeToggle}</div> : null}
        {grid}
      </div>
    );
  }

  return (
    <div className="grid gap-2 lg:grid-cols-[minmax(0,1fr)_320px]">
      {grid}
      <GridInspector
        activeCell={activeCell}
        cellSelection={cellSelection}
        sorting={sorting}
        columnFilters={columnFilters}
        rowCount={rows.length}
      >
        <div className="flex flex-col gap-2">
          {themeToggle}
          <Button
            type="button"
            variant="secondary"
            className="bg-card hover:bg-background"
            onClick={resetDemo}
          >
            Reset demo
          </Button>
        </div>
      </GridInspector>
    </div>
  );
}
