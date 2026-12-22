"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  exportCsv,
  Grid,
  GridErrorList,
  useGridForm,
  type CellAddress,
  type GridAsyncValidate,
  type GridCellSelectionState,
  type GridColumnDef,
  type GridColumnFiltersState,
  type GridColumnOrderState,
  type GridColumnPinningState,
  type GridColumnVisibilityState,
  type GridColumnSizingState,
  type GridForm,
  type GridSortingState,
  type GridSubmission,
  type GridSubmitOutcome,
  type GridSubmitResult,
} from "@niano/gridly";
import { LineIcon } from "@/components/line-icon";
import { GridInspector } from "@/components/demos/grid-inspector";
import { createPeople, parsePeople, peopleColumns, type Person } from "@/components/demos/people";
import { wait } from "@/components/demos/form-demo";
import { LiveCodeBlock } from "@/components/docs/live-code-block";
import { OpenInStackblitz } from "@/components/playground/open-in-stackblitz";
import { playgroundCode } from "@/components/playground/playground-code";
import { SettingsPanel } from "@/components/playground/settings-panel";
import {
  defaultSettings,
  readSettings,
  writeSettings,
  type PlaygroundSettings,
} from "@/components/playground/settings";
import { Button } from "@/components/ui/button";

/** Keeps the person in view while the other columns scroll. */
const initialPinning: GridColumnPinningState = { left: ["name"], right: [] };

type Notice = { ok: boolean; title: string; details: string[] };

/** Import problems listed at once; a broken file can have one per row. */
const MAX_LISTED_ERRORS = 5;

/** Salaries above this are refused by the pretend server. */
const SALARY_LIMIT = 500_000;

const getRowId = (row: Person) => row.id;

function downloadCsv(text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "gridly-playground.csv";
  link.click();
  URL.revokeObjectURL(url);
}

/** Emails that contain "taken" are already in use on the pretend server. */
function emailCheck(latency: number, failRate: number): GridAsyncValidate<Person> {
  return async (cells, { signal }) => {
    await wait(latency, signal);
    if (Math.random() * 100 < failRate) throw new Error("The check failed");
    return cells.map((cell) =>
      String(cell.value).toLowerCase().includes("taken") ? "This email is already in use" : null,
    );
  };
}

function useColumns(settings: PlaygroundSettings): GridColumnDef<Person>[] {
  const { editable, sortable, filterable, pinnable, resizable, reorderable, hideable } = settings;
  const { asyncEmail, latency, failRate } = settings;
  return useMemo(() => {
    const check = editable && asyncEmail ? emailCheck(latency, failRate) : undefined;
    const off = { editable, sortable, filterable, pinnable, resizable, reorderable, hideable };
    return peopleColumns.map((column) => {
      const next: GridColumnDef<Person> = { ...column };
      for (const [key, on] of Object.entries(off) as Array<[keyof typeof off, boolean]>) {
        if (!on) next[key] = false;
      }
      if (check !== undefined && column.id === "email") next.validateAsync = check;
      return next;
    });
  }, [
    editable,
    sortable,
    filterable,
    pinnable,
    resizable,
    reorderable,
    hideable,
    asyncEmail,
    latency,
    failRate,
  ]);
}

/** Calls useGridForm for its children, so the grid can switch it on and off. */
function FormHost({
  initialData,
  columns,
  onSubmit,
  children,
}: {
  initialData: Person[];
  columns: GridColumnDef<Person>[];
  onSubmit: (submission: GridSubmission<Person>) => Promise<void | GridSubmitResult>;
  children: (form: GridForm<Person>) => ReactNode;
}) {
  const form = useGridForm({ initialData, columns, getRowId, onSubmit });
  return children(form);
}

const outcomeText: Record<GridSubmitOutcome["status"], string> = {
  submitted: "Saved.",
  unchanged: "Nothing to save.",
  busy: "Still saving.",
  blocked: "Fix the errors first.",
  rejected: "The server rejected some cells.",
  failed: "Saving failed. Try again.",
};

export function PlaygroundGrid({ gridlyVersion }: { gridlyVersion: string }) {
  const [settings, setSettings] = useState<PlaygroundSettings>(defaultSettings);
  const [rows, setRows] = useState<Person[]>(() => createPeople());
  // A new key starts the grid with an empty undo history for a new dataset.
  const [dataset, setDataset] = useState(0);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [sorting, setSorting] = useState<GridSortingState>([]);
  const [columnFilters, setColumnFilters] = useState<GridColumnFiltersState>([]);
  const [columnPinning, setColumnPinning] = useState(initialPinning);
  const [columnOrder, setColumnOrder] = useState<GridColumnOrderState>([]);
  const [columnSizing, setColumnSizing] = useState<GridColumnSizingState>({});
  const [columnVisibility, setColumnVisibility] = useState<GridColumnVisibilityState>({});
  const [activeCell, setActiveCell] = useState<CellAddress | null>(null);
  const [cellSelection, setCellSelection] = useState<GridCellSelectionState>([]);
  const columns = useColumns(settings);

  const loadRows = (next: Person[]) => {
    setRows(next);
    setDataset((current) => current + 1);
    setSorting([]);
    setColumnFilters([]);
    setActiveCell(null);
    setCellSelection([]);
    setSaveMessage(null);
  };

  // Settings come from the address after the first render, so the server and the browser agree.
  useEffect(() => {
    const initial = readSettings(window.location.search);
    setSettings(initial);
    if (initial.rows !== defaultSettings.rows) loadRows(createPeople(initial.rows));
  }, []);

  const changeSettings = (next: Partial<PlaygroundSettings>) => {
    const merged = { ...settings, ...next };
    setSettings(merged);
    const { pathname, hash } = window.location;
    window.history.replaceState(null, "", `${pathname}${writeSettings(merged)}${hash}`);
    if (next.rows !== undefined && next.rows !== settings.rows) loadRows(createPeople(next.rows));
  };

  const save = async ({ data, changedRows }: GridSubmission<Person>) => {
    await wait(400);
    if (settings.submitFails) throw new Error("The server is not reachable");
    const errors = settings.serverErrors
      ? changedRows
          .filter((row) => row.salary > SALARY_LIMIT)
          .map((row) => ({
            rowId: row.id,
            columnId: "salary",
            message: "Over the approved budget of $500,000",
          }))
      : [];
    if (errors.length > 0) return { errors };
    setRows(data);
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

  const resetTable = () => {
    loadRows(createPeople(settings.rows));
    setColumnPinning(initialPinning);
    setColumnOrder([]);
    setColumnSizing({});
    setColumnVisibility({});
    setNotice(null);
  };

  const viewProps = {
    className: settings.theme === "custom" ? "demo-grid demo-grid--custom" : "demo-grid",
    rowHeight: settings.rowHeight,
    overscan: settings.overscan,
    // Left out on "auto", so the grid decides from the number of columns.
    ...(settings.columnVirtualization === "auto"
      ? {}
      : { columnVirtualization: settings.columnVirtualization === "on" }),
    columnOverscan: settings.columnOverscan,
    height: settings.height === "400" ? 400 : settings.height,
    activeCell,
    onActiveCellChange: setActiveCell,
    cellSelection,
    onCellSelectionChange: setCellSelection,
    sorting,
    onSortingChange: setSorting,
    columnFilters,
    onColumnFiltersChange: setColumnFilters,
    columnPinning,
    onColumnPinningChange: setColumnPinning,
    columnOrder,
    onColumnOrderChange: setColumnOrder,
    columnVisibility,
    onColumnVisibilityChange: setColumnVisibility,
    columnSizing,
    onColumnSizingChange: setColumnSizing,
  };

  const body = (form: GridForm<Person>) => {
    const data = form.data;
    const changed = form.changes.length;
    return (
      <>
        <div className="flex flex-wrap items-center gap-2 px-2 pb-1">
          {settings.csv ? (
            <>
              <Button
                type="button"
                onClick={() => downloadCsv(exportCsv(data, peopleColumns, { columnVisibility }))}
              >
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
            </>
          ) : null}
          <Button type="button" variant="secondary" onClick={resetTable}>
            <LineIcon name="undo" />
            Reset table
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={!form.canUndo}
            onClick={() => form.undo()}
          >
            Undo
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={!form.canRedo}
            onClick={() => form.redo()}
          >
            Redo
          </Button>
          <p role="status" className="ml-auto text-sm text-muted-foreground">
            {changed === 0
              ? "No changes"
              : `${changed.toLocaleString("en-US")} changed ${changed === 1 ? "cell" : "cells"}`}
            {form.isValidating ? " · checking emails…" : ""}
            {saveMessage !== null ? ` · ${saveMessage}` : ""}
          </p>
          <Button
            type="button"
            variant="secondary"
            disabled={!form.isDirty}
            onClick={() => {
              form.reset();
              setSaveMessage(null);
            }}
          >
            Discard changes
          </Button>
          <Button
            type="button"
            disabled={form.isSubmitting}
            onClick={async () => {
              setSaveMessage(null);
              const outcome = await form.submit();
              setSaveMessage(outcomeText[outcome.status]);
            }}
          >
            <LineIcon name="send" />
            {form.isSubmitting ? "Saving…" : "Save changes"}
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
          <Grid<Person> {...form.gridProps} aria-label="People" {...viewProps} />
        </div>

        <GridErrorList form={form} className="rounded-lg bg-secondary px-3 py-2" />
        {settings.inspector ? (
          <GridInspector
            activeCell={activeCell}
            cellSelection={cellSelection}
            sorting={sorting}
            columnFilters={columnFilters}
            columnPinning={columnPinning}
            columnVisibility={columnVisibility}
            rowCount={data.length}
          />
        ) : null}
        {settings.code ? (
          <LiveCodeBlock title="Code for this setup" code={playgroundCode(settings)} />
        ) : null}
      </>
    );
  };

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <details open className="group rounded-lg bg-secondary px-4 py-3 sm:px-5">
        <summary className="flex cursor-pointer items-center gap-2 text-sm font-semibold select-none">
          <LineIcon name="sliders" />
          Settings
          <LineIcon name="chevron" className="ml-auto transition-transform group-open:rotate-180" />
        </summary>
        <div className="pt-4 pb-1">
          <SettingsPanel settings={settings} onChange={changeSettings} />
        </div>
      </details>
      <OpenInStackblitz settings={settings} version={gridlyVersion} />
      <FormHost key={`form-${dataset}`} initialData={rows} columns={columns} onSubmit={save}>
        {body}
      </FormHost>
    </div>
  );
}
