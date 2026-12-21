"use client";

import { useEffect, useMemo, useState } from "react";
import { Grid, type GridColumnDef, type GridColumnPinningState } from "@niano/gridly";

type WideRow = Record<string, string | number>;

const ROWS = 1_000;
const DEFAULT_COLUMNS = 120;
const COLUMN_CHOICES = [30, 120, 300];

const getRowId = (row: WideRow) => String(row.id);

/** Always the same values: the row number and the column number. */
function createRows(count: number, columns: number): WideRow[] {
  return Array.from({ length: count }, (_, row) => {
    const next: WideRow = { id: `r${row}`, name: `Row ${row}` };
    for (let column = 1; column < columns; column++) next[`c${column}`] = row * 1000 + column;
    return next;
  });
}

function createColumns(count: number): GridColumnDef<WideRow>[] {
  return Array.from({ length: count }, (_, index) =>
    index === 0
      ? { id: "name", header: "Name", width: 140, editable: true }
      : {
          id: `c${index}`,
          header: `Column ${index}`,
          width: 110,
          editable: true,
          editor: "number" as const,
        },
  );
}

/**
 * Hundreds of columns in one grid, for trying column virtualization. The address sets
 * `columns` (30, 120 or 300) and `virtual=0` to mount every column, for comparison.
 */
export function WideGrid() {
  // The address is read after the first render, so the server and the browser agree.
  const [columnCount, setColumnCount] = useState(DEFAULT_COLUMNS);
  const [virtual, setVirtual] = useState(true);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requested = Number(params.get("columns"));
    if (COLUMN_CHOICES.includes(requested)) setColumnCount(requested);
    if (params.get("virtual") === "0") setVirtual(false);
  }, []);

  const rows = useMemo(() => createRows(ROWS, columnCount), [columnCount]);
  const columns = useMemo(() => createColumns(columnCount), [columnCount]);
  const pinning = useMemo<GridColumnPinningState>(
    () => ({ left: ["name"], right: [`c${columnCount - 1}`] }),
    [columnCount],
  );

  return (
    <div className="flex flex-col gap-3">
      <p className="px-2 text-sm text-muted-foreground" data-testid="wide-summary">
        {ROWS.toLocaleString("en-US")} rows by {columnCount} columns. Column virtualization is{" "}
        {virtual ? "on" : "off"}.
      </p>
      <Grid<WideRow>
        key={`${columnCount}-${virtual}`}
        aria-label="Wide grid"
        data={rows}
        columns={columns}
        getRowId={getRowId}
        columnVirtualization={virtual}
        defaultColumnPinning={pinning}
        height={500}
        onSubmit={() => undefined}
      />
    </div>
  );
}
