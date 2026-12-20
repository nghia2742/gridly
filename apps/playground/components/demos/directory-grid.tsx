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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

type MemberStatus = "active" | "pending" | "paused";

type Member = {
  id: string;
  name: string;
  team: string;
  score: number;
  status: MemberStatus;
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

const memberStatuses: MemberStatus[] = ["active", "pending", "paused"];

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
      memberStatuses.includes(value as MemberStatus) ? null : "Choose active, pending or paused",
    cell: ({ value }) => {
      const status = value as MemberStatus;
      return (
        <Badge
          variant={status === "active" ? "default" : status === "pending" ? "secondary" : "ghost"}
          className="text-[13px]"
        >
          {status}
        </Badge>
      );
    },
    renderEditor: ({ value, commit }) => {
      const current = typeof value === "string" ? value : "active";
      return (
        <Select
          value={current}
          onValueChange={(next) => {
            if (typeof next === "string") commit(next);
          }}
        >
          <SelectTrigger aria-label="Status editor" className="w-full" size="sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {memberStatuses.map((status) => (
              <SelectItem key={status} value={status}>
                {status}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    },
  },
];

function formatCell(address: CellAddress | null): string {
  return address === null ? "None" : `${address.rowId} / ${address.columnId}`;
}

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
        {showThemeToggle ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[13px] text-muted-foreground">
              Double-click a cell to edit. Select cells and use Arrow keys, Enter, or clipboard
              shortcuts.
            </p>
            {themeToggle}
          </div>
        ) : null}
        {grid}
      </div>
    );
  }

  const selectedRange = cellSelection.at(-1);

  return (
    <div className="grid gap-2 lg:grid-cols-[minmax(0,1fr)_320px]">
      {grid}
      <aside className="flex min-w-0 flex-col gap-4 rounded-lg bg-secondary p-4 sm:p-5">
        <div className="flex flex-col gap-1">
          <h3 className="text-base font-semibold">Inspector</h3>
          <p className="text-[13px] leading-relaxed text-muted-foreground">
            Every value below is controlled state from the public Gridly props.
          </p>
        </div>

        <dl className="flex flex-col gap-2 text-sm">
          <div className="flex min-h-11 items-center justify-between gap-3 rounded-lg bg-card px-3 py-2">
            <dt className="text-muted-foreground">Active cell</dt>
            <dd className="text-right font-medium break-words">{formatCell(activeCell)}</dd>
          </div>
          <div className="flex min-h-11 items-center justify-between gap-3 rounded-lg bg-card px-3 py-2">
            <dt className="text-muted-foreground">Selection</dt>
            <dd className="text-right font-medium">
              {selectedRange
                ? `${selectedRange.anchorRowId} / ${selectedRange.anchorColumnId} → ${selectedRange.focusRowId} / ${selectedRange.focusColumnId}`
                : "None"}
            </dd>
          </div>
          <div className="flex min-h-11 items-center justify-between gap-3 rounded-lg bg-card px-3 py-2">
            <dt className="text-muted-foreground">Sorting</dt>
            <dd className="text-right font-medium">
              {sorting.length === 0
                ? "None"
                : sorting.map((entry) => `${entry.id} ${entry.desc ? "desc" : "asc"}`).join(", ")}
            </dd>
          </div>
          <div className="flex min-h-11 items-center justify-between gap-3 rounded-lg bg-card px-3 py-2">
            <dt className="text-muted-foreground">Filters</dt>
            <dd className="text-right font-medium">
              {columnFilters.length === 0
                ? "None"
                : columnFilters.map((entry) => `${entry.id}: ${String(entry.value)}`).join(", ")}
            </dd>
          </div>
          <div className="flex min-h-11 items-center justify-between gap-3 rounded-lg bg-card px-3 py-2">
            <dt className="text-muted-foreground">Rows in data</dt>
            <dd className="text-right font-medium">{rows.length}</dd>
          </div>
        </dl>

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

        <p className="text-[13px] leading-relaxed text-muted-foreground">
          Double-click a cell to edit. Drag or Shift+Arrow to select. Use Ctrl/Cmd+C, X and V for
          TSV clipboard operations. Escape clears focus and selection.
        </p>
      </aside>
    </div>
  );
}
