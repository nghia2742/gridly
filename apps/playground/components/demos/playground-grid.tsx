"use client";

import { useState } from "react";
import {
  exportCsv,
  Grid,
  importCsv,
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

type Person = {
  id: string;
  name: string;
  email: string;
  score: number;
  team: string;
  status: RowStatus;
};

type Notice = { ok: boolean; title: string; details: string[] };

const ROW_COUNT = 10_000;

/** Import problems listed at once; a broken file can have one per row. */
const MAX_LISTED_ERRORS = 5;

const firstNames = ["Maya", "Jon", "Priya", "Luca", "Noor", "Sam", "Elena", "Theo", "Aiko", "Omar"];
const lastNames = ["Chen", "Bell", "Shah", "Rossi", "Haddad", "Okafor", "Voss", "Martin", "Sato"];
const teams = ["Design systems", "Platform", "Data", "Product"];

function pick<T>(items: T[], index: number): T {
  return items[index % items.length] as T;
}

function createRows(): Person[] {
  return Array.from({ length: ROW_COUNT }, (_, index) => {
    const first = pick(firstNames, index);
    const last = pick(lastNames, index);
    return {
      id: `p${index + 1}`,
      name: `${first} ${last}`,
      email: `${first}.${last}${index + 1}@example.com`.toLowerCase(),
      score: 40 + ((index * 37) % 61),
      team: pick(teams, index),
      status: pick(rowStatuses, index),
    };
  });
}

const columns: GridColumnDef<Person>[] = [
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
  { id: "email", accessorKey: "email", header: "Email", filterable: true },
  {
    id: "score",
    accessorKey: "score",
    header: "Score",
    editable: true,
    editor: "number",
    validate: (value) =>
      typeof value === "number" && value >= 0 && value <= 100
        ? null
        : "Score must be a number from 0 to 100",
  },
  { id: "team", accessorKey: "team", header: "Team", editable: true, filterable: true },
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

/** Turns CSV text into rows; any problem rejects the whole file. */
function parseRows(text: string): { rows: Person[]; errors: string[] } {
  const result = importCsv(text, columns, { hasHeaderRow: true });
  if (!result.ok || result.rows === null) {
    return { rows: [], errors: result.errors.map((error) => error.message) };
  }
  const errors: string[] = [];
  const rows = result.rows.map((record, index) => {
    // importCsv keeps every value as text, and Number("") would be 0.
    const score = record.score?.trim() ? Number(record.score) : Number.NaN;
    const row = { ...record, id: `csv${index + 1}`, score } as Person;
    for (const column of columns) {
      const error = column.validate?.(row[column.id as keyof Person]);
      // The header is CSV row 1.
      if (error) errors.push(`Row ${index + 2}: ${error}`);
    }
    return row;
  });
  return { rows, errors };
}

function downloadCsv(text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "gridly-playground.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export function PlaygroundGrid() {
  const [rows, setRows] = useState<Person[]>(createRows);
  // A new key starts the grid with an empty undo history for a new dataset.
  const [dataset, setDataset] = useState(0);
  const [customTheme, setCustomTheme] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [sorting, setSorting] = useState<GridSortingState>([]);
  const [columnFilters, setColumnFilters] = useState<GridColumnFiltersState>([]);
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
    const { rows: imported, errors } = parseRows(await file.text());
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
        <Button type="button" onClick={() => downloadCsv(exportCsv(rows, columns))}>
          Export CSV
        </Button>
        <label className="inline-flex h-11 cursor-pointer items-center rounded-lg bg-secondary px-4 text-sm font-medium text-secondary-foreground transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring hover:bg-secondary/75 sm:h-10">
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
          {customTheme ? "Use default theme" : "Use custom theme"}
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            loadRows(createRows());
            setNotice(null);
          }}
        >
          Reset data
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

      <div className="grid items-start gap-2 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div data-ui className="site-ui-fragment min-w-0 bg-background p-2">
          <Grid<Person>
            key={dataset}
            data={rows}
            columns={columns}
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
        <GridInspector
          activeCell={activeCell}
          cellSelection={cellSelection}
          sorting={sorting}
          columnFilters={columnFilters}
          rowCount={rows.length}
        />
      </div>
    </div>
  );
}
