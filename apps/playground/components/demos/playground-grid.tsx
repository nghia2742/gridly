"use client";

import { useState } from "react";
import {
  exportCsv,
  Grid,
  type CellAddress,
  type GridCellSelectionState,
  type GridColumnFiltersState,
  type GridColumnOrderState,
  type GridColumnPinningState,
  type GridColumnSizingState,
  type GridSortingState,
} from "@gridly/react";
import { LineIcon } from "@/components/line-icon";
import { GridInspector } from "@/components/demos/grid-inspector";
import { createPeople, parsePeople, peopleColumns, type Person } from "@/components/demos/people";
import { Button } from "@/components/ui/button";

/** Keeps the person in view while the other columns scroll. */
const initialPinning: GridColumnPinningState = { left: ["name"], right: [] };

type Notice = { ok: boolean; title: string; details: string[] };

/** Import problems listed at once; a broken file can have one per row. */
const MAX_LISTED_ERRORS = 5;

function downloadCsv(text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "gridly-playground.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export function PlaygroundGrid() {
  const [rows, setRows] = useState<Person[]>(() => createPeople());
  // A new key starts the grid with an empty undo history for a new dataset.
  const [dataset, setDataset] = useState(0);
  const [customTheme, setCustomTheme] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [sorting, setSorting] = useState<GridSortingState>([]);
  const [columnFilters, setColumnFilters] = useState<GridColumnFiltersState>([]);
  const [columnPinning, setColumnPinning] = useState(initialPinning);
  const [columnOrder, setColumnOrder] = useState<GridColumnOrderState>([]);
  const [columnSizing, setColumnSizing] = useState<GridColumnSizingState>({});
  const [activeCell, setActiveCell] = useState<CellAddress | null>(null);
  const [cellSelection, setCellSelection] = useState<GridCellSelectionState>([]);

  const loadRows = (next: Person[]) => {
    setRows(next);
    setDataset((current) => current + 1);
    setSorting([]);
    setColumnFilters([]);
    setActiveCell(null);
    setCellSelection([]);
  };

  const handleImport = async (file: File | null) => {
    if (file === null) return;
    const { rows: imported, errors } = parsePeople(await file.text());
    if (errors.length > 0) {
      const hidden = errors.length - MAX_LISTED_ERRORS;
      setNotice({
        ok: false,
        title: "Import failed. The table was not changed.",
        details: [
          ...errors.slice(0, MAX_LISTED_ERRORS),
          ...(hidden > 0 ? [`${hidden} more problems`] : []),
        ],
      });
      return;
    }
    loadRows(imported);
    setNotice({
      ok: true,
      title: `Imported ${imported.length} ${imported.length === 1 ? "row" : "rows"}.`,
      details: [],
    });
  };

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex flex-wrap gap-2 px-2 pb-1">
        <Button type="button" onClick={() => downloadCsv(exportCsv(rows, peopleColumns))}>
          <LineIcon name="download" />
          Export CSV
        </Button>
        <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-lg bg-secondary px-4 text-sm font-medium text-secondary-foreground transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring hover:bg-secondary/75 sm:h-10">
          <LineIcon name="upload" />
          <span>Import CSV</span>
          <input
            type="file"
            accept=".csv,text/csv"
            aria-label="Import CSV file"
            className="sr-only"
            onClick={(event) => {
              // Lets the same file be chosen again.
              event.currentTarget.value = "";
            }}
            onChange={(event) => void handleImport(event.target.files?.item(0) ?? null)}
          />
        </label>
        <Button
          type="button"
          variant="secondary"
          aria-pressed={customTheme}
          onClick={() => setCustomTheme((active) => !active)}
        >
          <LineIcon name="theme" />
          {customTheme ? "Use default theme" : "Use custom theme"}
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            loadRows(createPeople());
            setColumnPinning(initialPinning);
            setColumnOrder([]);
            setColumnSizing({});
            setNotice(null);
          }}
        >
          <LineIcon name="undo" />
          Reset table
        </Button>
      </div>

      {notice !== null ? (
        <div
          role={notice.ok ? "status" : "alert"}
          className={
            notice.ok
              ? "rounded-lg bg-secondary p-4 text-sm"
              : "rounded-lg bg-destructive/10 p-4 text-sm text-destructive"
          }
        >
          <p className="font-medium">{notice.title}</p>
          {notice.details.length > 0 ? (
            <ul className="mt-2 list-inside list-disc">
              {notice.details.map((detail, index) => (
                <li key={index}>{detail}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <div data-ui className="site-ui-fragment min-w-0 bg-background p-2">
        <Grid<Person>
          key={dataset}
          data={rows}
          columns={peopleColumns}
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
          columnPinning={columnPinning}
          onColumnPinningChange={setColumnPinning}
          columnOrder={columnOrder}
          onColumnOrderChange={setColumnOrder}
          columnSizing={columnSizing}
          onColumnSizingChange={setColumnSizing}
          onDataChange={setRows}
        />
      </div>
      <GridInspector
        activeCell={activeCell}
        cellSelection={cellSelection}
        sorting={sorting}
        columnFilters={columnFilters}
        columnPinning={columnPinning}
        rowCount={rows.length}
      />
    </div>
  );
}
