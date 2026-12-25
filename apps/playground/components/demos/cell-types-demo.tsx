"use client";

import { useState } from "react";
import { Grid, useGridForm, type CellAddress, type GridColumnDef } from "@niano/gridly";

type Player = { id: string; name: string; score: number; team: string; active: boolean };

const players: Player[] = [
  { id: "p1", name: "Maya Chen", score: 42000, team: "design", active: true },
  { id: "p2", name: "Luis Ortiz", score: 38500, team: "sales", active: false },
  { id: "p3", name: "Aiko Tanaka", score: 51200, team: "design", active: true },
];

const columns: GridColumnDef<Player>[] = [
  { id: "name", header: "Name", width: 180, editable: true },
  { id: "score", header: "Score", width: 130, editable: true, editor: "number" },
  {
    id: "team",
    header: "Team",
    width: 150,
    editable: true,
    editor: "select",
    options: [
      { value: "design", label: "Design" },
      { value: "sales", label: "Sales" },
    ],
  },
  { id: "active", header: "Active", width: 100, editable: true, editor: "checkbox" },
];

const getRowId = (row: Player) => row.id;

/** One column for each cell type, and what the active cell stores. */
export function CellTypesDemo() {
  const form = useGridForm({ initialData: players, columns, getRowId });
  const [activeCell, setActiveCell] = useState<CellAddress | null>(null);
  const row = form.data.find((entry) => entry.id === activeCell?.rowId);
  const column = columns.find((entry) => entry.id === activeCell?.columnId);
  const value: unknown = row?.[column?.id as keyof Player];

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div data-ui className="site-ui-fragment min-w-0 p-2 bg-background">
        <Grid<Player>
          {...form.gridProps}
          activeCell={activeCell}
          onActiveCellChange={setActiveCell}
          aria-label="One column for each cell type"
          className="demo-grid"
          height={220}
        />
      </div>
      <p role="status" className="rounded-lg bg-secondary px-3 py-2 text-sm">
        {row && column ? (
          <>
            {String(column.header)} stores{" "}
            <code>{value === undefined ? "undefined" : JSON.stringify(value)}</code>, a{" "}
            <code>{typeof value}</code>.
          </>
        ) : (
          "Select a cell to see what it stores."
        )}
      </p>
    </div>
  );
}
