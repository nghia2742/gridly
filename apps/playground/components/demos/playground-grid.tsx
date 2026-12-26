"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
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
  type GridRowSelectionContext,
  type GridRowSelectionState,
  type GridSortingState,
  type GridSubmission,
  type GridSubmitOutcome,
  type GridSubmitResult,
} from "@niano/gridly";
import { LineIcon } from "@/components/line-icon";
import { GridInspector } from "@/components/demos/grid-inspector";
import {
  addExtraValues,
  columnsFor,
  createPeople,
  createPerson,
  csvColumnCount,
  parsePeople,
  type Person,
} from "@/components/demos/people";
import { wait } from "@/components/demos/form-demo";
import { CodeActions } from "@/components/playground/code-actions";
import { SetupCode } from "@/components/playground/setup-code";
import { SettingsPanel } from "@/components/playground/settings-panel";
import {
  columnCounts,
  defaultSettings,
  readSettings,
  writeSettings,
  type PlaygroundSettings,
} from "@/components/playground/settings";
import { useBadPaste, usePlayGestures } from "@/components/playground/use-play-gestures";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Keeps the person in view while the other columns scroll. */
const initialPinning: GridColumnPinningState = { left: ["name"], right: [] };

type Notice = { ok: boolean; title: string; details: string[] };

/** Import problems listed at once; a broken file can have one per row. */
const MAX_LISTED_ERRORS = 5;

/** Salaries above this are refused by the pretend server. */
const SALARY_LIMIT = 500_000;

/** Buttons that belong together: a full row on phones, side by side above. */
const buttonGroup =
  "flex w-full flex-wrap gap-2 *:flex-auto max-[350px]:*:px-2 max-[350px]:[&_svg]:hidden sm:w-auto sm:*:flex-none";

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
  const { asyncEmail, latency, failRate, columns, totals } = settings;
  return useMemo(() => {
    const check = editable && asyncEmail ? emailCheck(latency, failRate) : undefined;
    const off = { editable, sortable, filterable, pinnable, resizable, reorderable, hideable };
    return columnsFor(columns).map((column) => {
      const next: GridColumnDef<Person> = { ...column };
      for (const [key, on] of Object.entries(off) as Array<[keyof typeof off, boolean]>) {
        if (!on) next[key] = false;
      }
      if (!totals) delete next.summary;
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
    columns,
    totals,
  ]);
}

/** Renders nothing: it watches the form's errors from inside it. */
function BadPasteWatch({
  form,
  gesture,
}: {
  form: GridForm<Person>;
  gesture: Parameters<typeof useBadPaste>[1];
}) {
  useBadPaste(form.errors, gesture);
  return null;
}

/** Whether the grid with `count` columns has the column `id`. */
const hasColumn = (id: string, count: number) => !/^c\d+$/.test(id) || Number(id.slice(1)) <= count;

/** Calls useGridForm for its children, so the grid can switch it on and off. */
function FormHost({
  initialData,
  columns,
  onSubmit,
  createRow,
  children,
}: {
  initialData: Person[];
  columns: GridColumnDef<Person>[];
  onSubmit: (submission: GridSubmission<Person>) => Promise<void | GridSubmitResult>;
  createRow: (() => Person) | undefined;
  children: (form: GridForm<Person>) => ReactNode;
}) {
  const form = useGridForm({
    initialData,
    columns,
    getRowId,
    onSubmit,
    createRow,
    pasteOverflow: "addRows",
  });
  return children(form);
}

/**
 * The settings, open from the tablet width up. On a phone they start closed, so the table
 * is on the first screen; until React knows the width, CSS hides them there.
 */
function SettingsDetails({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<boolean | null>(null);
  useEffect(() => setOpen(window.matchMedia("(min-width: 40rem)").matches), []);
  return (
    <details
      open={open ?? true}
      onToggle={(event) => {
        if (open !== null) setOpen(event.currentTarget.open);
      }}
      className="group rounded-lg bg-secondary px-4 py-3 sm:px-5"
    >
      <summary className="flex cursor-pointer items-center gap-2 text-sm font-semibold select-none">
        <LineIcon name="sliders" />
        Settings
        <LineIcon name="chevron" className="ml-auto transition-transform group-open:rotate-180" />
      </summary>
      <div className={cn("pt-4 pb-1", open === null && "max-sm:hidden")}>{children}</div>
    </details>
  );
}

const outcomeText: Record<GridSubmitOutcome["status"], string> = {
  submitted: "Saved.",
  unchanged: "Nothing to save.",
  busy: "Still saving.",
  blocked: "Fix the errors first.",
  rejected: "The server rejected some cells.",
  partial: "Some rows were saved.",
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
  const [rowSelection, setRowSelection] = useState<GridRowSelectionState>([]);
  const columns = useColumns(settings);
  const play = usePlayGestures();
  /** The form's draft: it gets the values of added columns, as `rows` does. */
  const draft = useRef(rows);

  const loadRows = (next: Person[], columnCount = settings.columns) => {
    setRows(addExtraValues(next, columnCount));
    setDataset((current) => current + 1);
    setSorting([]);
    setColumnFilters([]);
    setActiveCell(null);
    setCellSelection([]);
    setRowSelection([]);
    setSaveMessage(null);
  };

  // Settings come from the address after the first render, so the server and the browser agree.
  useEffect(() => {
    const initial = readSettings(window.location.search);
    setSettings(initial);
    if (initial.rows !== defaultSettings.rows) {
      loadRows(createPeople(initial.rows), initial.columns);
    } else {
      addExtraValues(rows, initial.columns);
    }
  }, []);

  /** Forgets what the state says about columns that are no longer there. */
  const dropColumns = (count: number) => {
    const has = (id: string) => hasColumn(id, count);
    const ofColumns = <Value,>(state: Record<string, Value>) =>
      Object.fromEntries(Object.entries(state).filter(([id]) => has(id)));
    setColumnPinning(({ left, right }) => ({ left: left.filter(has), right: right.filter(has) }));
    setColumnOrder((order) => order.filter(has));
    setColumnSizing(ofColumns);
    setColumnVisibility(ofColumns);
    setSorting((entries) => entries.filter(({ id }) => has(id)));
    setColumnFilters((entries) => entries.filter(({ id }) => has(id)));
    setActiveCell((cell) => (cell !== null && has(cell.columnId) ? cell : null));
    setCellSelection((ranges) =>
      ranges.filter((range) => has(range.anchorColumnId) && has(range.focusColumnId)),
    );
  };

  const applySettings = (merged: PlaygroundSettings) => {
    setSettings(merged);
    const { pathname, hash } = window.location;
    window.history.replaceState(null, "", `${pathname}${writeSettings(merged)}${hash}`);
  };

  const changeSettings = (next: Partial<PlaygroundSettings>) => {
    const merged = { ...settings, ...next };
    applySettings(merged);
    if (merged.columns !== settings.columns) {
      addExtraValues(rows, merged.columns);
      addExtraValues(draft.current, merged.columns);
      if (merged.columns < settings.columns) dropColumns(merged.columns);
    }
    if (merged.rows !== settings.rows) loadRows(createPeople(merged.rows), merged.columns);
  };

  const createRow = settings.rowActions ? () => createPerson(settings.columns) : undefined;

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
    const text = await file.text();
    const { rows: imported, errors } = parsePeople(text);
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
    // A file with more columns brings them along; one with 12 keeps the grid as it is.
    const fileColumns = columnCounts.find((count) => count === csvColumnCount(text));
    const shown = fileColumns !== undefined && fileColumns > 12 ? fileColumns : settings.columns;
    if (shown !== settings.columns) {
      applySettings({ ...settings, columns: shown });
      dropColumns(shown);
    }
    loadRows(imported, shown);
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
    onCellSelectionChange: (next: GridCellSelectionState) => {
      setCellSelection(next);
      play.selectionChanged(next);
    },
    sorting,
    onSortingChange: setSorting,
    columnFilters,
    onColumnFiltersChange: setColumnFilters,
    columnPinning,
    onColumnPinningChange: (next: GridColumnPinningState) => {
      setColumnPinning(next);
      play.tick("arrange");
    },
    columnOrder,
    onColumnOrderChange: (next: GridColumnOrderState) => {
      setColumnOrder(next);
      play.tick("arrange");
    },
    columnVisibility,
    onColumnVisibilityChange: (next: GridColumnVisibilityState) => {
      const back = Object.entries(columnVisibility).some(
        ([id, shown]) => !shown && next[id] !== false,
      );
      setColumnVisibility(next);
      if (back) play.tick("restore");
    },
    columnSizing,
    onColumnSizingChange: setColumnSizing,
    find: settings.find,
    selectableRows: settings.selectRows,
    rowSelection,
    onRowSelectionChange: setRowSelection,
    ...(settings.pages ? { defaultPagination: { pageIndex: 0, pageSize: 50 } } : {}),
  };

  const body = (form: GridForm<Person>) => {
    const data = form.data;
    draft.current = data;
    const counted = [
      [form.changes.length, "changed", "cell"],
      [form.addedRows.length, "added", "row"],
      [form.deletedRows.length, "deleted", "row"],
    ] as const;
    const summary = counted
      .filter(([count]) => count > 0)
      .map(
        ([count, what, noun]) =>
          `${count.toLocaleString("en-US")} ${what} ${noun}${count === 1 ? "" : "s"}`,
      )
      .join(" · ");
    return (
      // Hidden, not removed, while the code shows: edits, scroll and selection stay.
      <div hidden={settings.code} className="flex min-w-0 flex-col gap-2">
        {/* On phones each group is a row of its own, shared evenly by its buttons. */}
        <div className="flex flex-wrap items-center gap-2 px-2 pb-1">
          {settings.csv ? (
            <div className={buttonGroup}>
              <Button
                type="button"
                onClick={() => downloadCsv(exportCsv(data, columns, { columnVisibility }))}
              >
                <LineIcon name="download" />
                Export CSV
              </Button>
              <label className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-lg bg-secondary px-4 text-sm font-medium text-secondary-foreground transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring hover:bg-secondary/75 sm:h-10">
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
            </div>
          ) : null}
          <div className={buttonGroup}>
            <Button type="button" variant="secondary" onClick={resetTable}>
              <LineIcon name="undo" />
              Reset table
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={!form.canUndo}
              onClick={() => {
                play.gesture.current = "undo";
                form.undo();
              }}
            >
              Undo
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={!form.canRedo}
              onClick={() => {
                play.gesture.current = "other";
                form.redo();
              }}
            >
              Redo
            </Button>
            {createRow !== undefined && settings.editable ? (
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  play.gesture.current = "other";
                  form.addRows();
                }}
              >
                Add row
              </Button>
            ) : null}
          </div>
          <div className={`${buttonGroup} items-center sm:ml-auto`}>
            <p role="status" className="w-full px-0! text-sm text-muted-foreground sm:w-auto">
              {summary || "No changes"}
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
                if (outcome.status === "submitted") play.tick("save");
              }}
            >
              <LineIcon name="send" />
              {form.isSubmitting ? "Saving…" : "Save changes"}
            </Button>
          </div>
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

        <div data-ui className="site-ui-fragment min-w-0 bg-background p-2" {...play.gridEvents}>
          <Grid<Person>
            {...form.gridProps}
            onDataChange={(next: Person[]) => {
              play.dataChanged(form.data, next);
              form.gridProps.onDataChange(next);
            }}
            aria-label="People"
            {...viewProps}
            {...(createRow !== undefined && settings.editable
              ? {
                  renderSelectionActions: ({ rowIds, clear }: GridRowSelectionContext) => (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        play.gesture.current = "other";
                        form.deleteRows(rowIds);
                        clear();
                      }}
                    >
                      Delete rows
                    </Button>
                  ),
                }
              : {})}
          />
        </div>

        <div
          onClickCapture={(event) => {
            const onItem = (event.target as Element).closest(".gridly-error-list-item") !== null;
            if (onItem) play.tick("find");
          }}
        >
          <GridErrorList form={form} className="rounded-lg bg-secondary px-3 py-2" />
        </div>
        <BadPasteWatch form={form} gesture={play.gesture} />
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
      </div>
    );
  };

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <SettingsDetails>
        <SettingsPanel settings={settings} onChange={changeSettings} />
      </SettingsDetails>
      <CodeActions
        settings={settings}
        version={gridlyVersion}
        showCode={settings.code}
        onShowCodeChange={(code) => changeSettings({ code })}
      />
      {settings.code ? <SetupCode settings={settings} /> : null}
      <FormHost
        key={`form-${dataset}`}
        initialData={rows}
        columns={columns}
        onSubmit={save}
        createRow={createRow}
      >
        {body}
      </FormHost>
    </div>
  );
}
