"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import {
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
  type GridRowSelectionState,
  type GridSortingState,
  type GridSubmission,
  type GridSubmitResult,
  type GridToolbarItem,
} from "@niano/gridly";
import { Keys } from "@/components/keys";
import { LineIcon } from "@/components/line-icon";
import { Button } from "@/components/ui/button";
import {
  addExtraValues,
  columnsFor,
  createPeople,
  createPeopleInChunks,
  createPerson,
  csvColumnCount,
  parsePeople,
  type Person,
} from "@/components/demos/people";
import { wait } from "@/components/demos/form-demo";
import { CodeActions } from "@/components/playground/code-actions";
import { SetupCode } from "@/components/playground/setup-code";
import { SettingsPanel } from "@/components/playground/settings-panel";
import { Coach } from "@/components/playground/how-to-play";
import {
  columnCounts,
  defaultSettings,
  readSettings,
  writeSettings,
  type PlaygroundSettings,
} from "@/components/playground/settings";
import { useBadPaste, usePlayGestures } from "@/components/playground/use-play-gestures";

/** Keeps the person in view while the other columns scroll. */
const initialPinning: GridColumnPinningState = { left: ["name"], right: [] };

type Notice = { ok: boolean; title: string; details: string[] };

/** Import problems listed at once; a broken file can have one per row. */
const MAX_LISTED_ERRORS = 5;

/** Tables from this size are made in pieces, so that the page stays responsive. */
const LARGE_TABLE = 100_000;

/** Salaries above this are refused by the pretend server. */
const SALARY_LIMIT = 500_000;

const getRowId = (row: Person) => row.id;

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

/** What the table says about itself, in one line. Only what has a value is there. */
function StatusBar({
  settings: { editable, rowActions, selectRows, inspector },
  entries,
  rowCount,
}: {
  settings: PlaygroundSettings;
  entries: Array<[string, string]>;
  rowCount: number;
}) {
  return (
    <div className="pg-status">
      {editable ? (
        <p>
          <span className="pointer-coarse:hidden">
            <b>Right-click a cell</b> to{" "}
            {rowActions ? "insert, duplicate or delete rows" : "copy, filter or delete rows"}, or
            press <Keys>Shift + F10</Keys>.
          </span>
          {selectRows ? (
            <span className="hidden pointer-coarse:inline">
              <b>Tick a row</b> to {rowActions ? "duplicate or delete it" : "delete it"}.
            </span>
          ) : null}
        </p>
      ) : null}
      {inspector ? (
        <dl aria-label="Grid state">
          {entries
            .filter(([, value]) => value !== "")
            .map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd title={value}>{value}</dd>
              </div>
            ))}
          <div>
            <dt>Rows</dt>
            <dd>{rowCount.toLocaleString("en-US")}</dd>
          </div>
        </dl>
      ) : null}
    </div>
  );
}

/**
 * Title, settings and table. From 1024px the settings stand left of the table and start open; below
 * that they are a sheet over the lower half of the window, so the table stays in view while they change it.
 */
function Workbench({
  settings,
  actions,
  children,
}: {
  settings: (hide: ReactNode) => ReactNode;
  actions: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState<boolean | null>(null);
  const panelId = useId();
  const showButton = useRef<HTMLButtonElement>(null),
    hideButton = useRef<HTMLButtonElement>(null),
    table = useRef<HTMLDivElement>(null);
  const isSheet = () => !matchMedia("(min-width:1024px)").matches;
  const show = (next: boolean) => {
    flushSync(() => setOpen(next));
    (next ? hideButton : showButton).current?.focus({ preventScroll: true });
    if (next && isSheet())
      table.current?.querySelector(".pg-table")?.scrollIntoView({
        block: "start",
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      });
  };
  const latest = useRef(show);
  useEffect(() => {
    latest.current = show;
  });
  useEffect(() => {
    if (open !== true) return;
    const esc = (event: globalThis.KeyboardEvent) => {
      // Only from the sheet itself: menus and the find bar keep their own Escape.
      const at = event.target as Element;
      if (event.key === "Escape" && isSheet() && (at === document.body || at.closest(".pg-panel")))
        latest.current(false);
    };
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [open]);
  const hide = (
    <button
      ref={hideButton}
      type="button"
      aria-label="Hide settings"
      aria-controls={panelId}
      title="Hide settings"
      onClick={() => show(false)}
      className="pg-hide"
    >
      <LineIcon name="chevron" className="lg:rotate-90" />
    </button>
  );
  return (
    <div className="pg-bench" data-open={open === null ? undefined : open}>
      <header className="pg-head">
        <h1>Playground</h1>
        <p>One table with every Gridly feature.</p>
        <div>
          <Button
            ref={showButton}
            type="button"
            variant="secondary"
            className="pg-show max-sm:gap-1.5 max-sm:px-3"
            aria-expanded={open ?? false}
            aria-controls={panelId}
            onClick={() => show(open !== true)}
          >
            <LineIcon name="sliders" />
            Settings
          </Button>
          {actions}
        </div>
      </header>
      <div id={panelId} className="pg-panel">
        {settings(hide)}
      </div>
      <div ref={table} className="pg-main">
        {children}
      </div>
    </div>
  );
}

export function PlaygroundGrid({ gridlyVersion }: { gridlyVersion: string }) {
  const [settings, setSettings] = useState<PlaygroundSettings>(defaultSettings);
  const [rows, setRows] = useState<Person[]>(() => createPeople());
  // A new key starts the grid with an empty undo history for a new dataset.
  const [dataset, setDataset] = useState(0);
  const [notice, setNotice] = useState<Notice | null>(null);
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
  const fileInput = useRef<HTMLInputElement>(null);
  /** The form's draft: it gets the values of added columns, as `rows` does. */
  const draft = useRef(rows);
  const formRef = useRef<GridForm<Person>>(null);
  /** The original rows are still the sample ones: nothing was imported or saved. */
  const isSample = useRef(true);
  /** Rows of a large table that is being made. */
  const [making, setMaking] = useState<number | null>(null);
  /** The table asked for last; one that takes longer is dropped. */
  const wanted = useRef(0);

  const resetView = () => {
    setSorting([]);
    setColumnFilters([]);
    setActiveCell(null);
    setCellSelection([]);
    setRowSelection([]);
  };

  const loadRows = (next: Person[], columnCount = settings.columns) => {
    wanted.current += 1;
    setMaking(null);
    setRows(addExtraValues(next, columnCount));
    setDataset((current) => current + 1);
    resetView();
  };

  // Settings come from the address after the first render, so the server and the browser agree.
  useEffect(() => {
    const initial = readSettings(window.location.search);
    setSettings(initial);
    if (initial.rows !== defaultSettings.rows) {
      loadSample(initial.rows, initial.columns);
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
    if (merged.rows !== settings.rows) loadSample(merged.rows, merged.columns);
  };

  const loadSample = (count: number, columnCount = settings.columns) => {
    const show = (next: Person[]) => {
      loadRows(next, columnCount);
      isSample.current = true;
    };
    if (count < LARGE_TABLE) {
      show(createPeople(count));
      return;
    }
    const run = (wanted.current += 1);
    setMaking(count);
    void createPeopleInChunks(count, () => wanted.current === run).then((next) => {
      if (next !== null) show(next);
    });
  };

  const createRow =
    settings.rowActions && settings.editable ? () => createPerson(settings.columns) : undefined;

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
    isSample.current = false;
    play.tick("save");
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
    isSample.current = false;
    setNotice({
      ok: true,
      title: `Imported ${imported.length} ${imported.length === 1 ? "row" : "rows"}.`,
      details: [],
    });
  };

  const resetTable = () => {
    const form = formRef.current;
    // Over the sample rows only the edits have to go, so Undo can bring them back.
    if (isSample.current && form !== null && !form.isSubmitting) {
      form.reset();
      resetView();
    } else {
      loadSample(settings.rows);
    }
    setColumnPinning(initialPinning);
    setColumnOrder([]);
    setColumnSizing({});
    setColumnVisibility({});
    setNotice(null);
  };

  const toolbar: GridToolbarItem[] = [
    "default",
    "|",
    ...(settings.csv
      ? ([
          {
            id: "import",
            label: "Import CSV",
            icon: <LineIcon name="upload" />,
            onSelect: () => fileInput.current?.click(),
          },
          "exportCsv",
        ] satisfies GridToolbarItem[])
      : []),
    {
      id: "reset",
      label: "Reset table",
      icon: <LineIcon name="restart" />,
      onSelect: resetTable,
    },
  ];

  const viewProps = {
    toolbar,
    className: settings.theme === "custom" ? "demo-grid demo-grid--custom" : "demo-grid",
    rowHeight: settings.rowHeight,
    overscan: settings.overscan,
    // Left out on "auto", so the grid decides from the number of columns.
    ...(settings.columnVirtualization === "auto"
      ? {}
      : { columnVirtualization: settings.columnVirtualization === "on" }),
    columnOverscan: settings.columnOverscan,
    height:
      settings.height === "fit" ? "var(--fit)" : settings.height === "400" ? 400 : settings.height,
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
    ...(making === null ? {} : { loading: true }),
    selectableRows: settings.selectRows,
    rowSelection,
    onRowSelectionChange: setRowSelection,
    ...(settings.pages ? { defaultPagination: { pageIndex: 0, pageSize: 50 } } : {}),
  };

  const range = cellSelection.at(-1);
  const at = (rowId: string, columnId: string) => `${rowId} / ${columnId}`;
  const isPinnedAsFirst =
    columnPinning.left.join() === initialPinning.left.join() && columnPinning.right.length === 0;
  const filterText = (value: unknown) => {
    if (typeof value !== "object" || value === null) return String(value);
    const { operator, ...rest } = value as Record<string, unknown>;
    const values = Object.values(rest).flat().join(", ");
    return operator === "anyOf" ? values : `${String(operator)} ${values}`.trim();
  };
  const stateEntries: Array<[string, string]> = [
    ["Cell", activeCell === null ? "" : at(activeCell.rowId, activeCell.columnId)],
    [
      "Selection",
      range &&
      (range.anchorRowId !== range.focusRowId || range.anchorColumnId !== range.focusColumnId)
        ? `${at(range.anchorRowId, range.anchorColumnId)} to ${at(range.focusRowId, range.focusColumnId)}`
        : "",
    ],
    ["Sorted", sorting.map((entry) => `${entry.id} ${entry.desc ? "desc" : "asc"}`).join(", ")],
    ["Filters", columnFilters.map((entry) => `${entry.id}: ${filterText(entry.value)}`).join(", ")],
    [
      "Pinned",
      isPinnedAsFirst
        ? ""
        : [
            ...columnPinning.left.map((id) => `${id} left`),
            ...columnPinning.right.map((id) => `${id} right`),
          ].join(", ") || "none",
    ],
    [
      "Hidden",
      Object.entries(columnVisibility)
        .filter(([, shown]) => !shown)
        .map(([id]) => id)
        .join(", "),
    ],
  ];

  const body = (form: GridForm<Person>) => {
    const data = form.data;
    draft.current = data;
    formRef.current = form;
    return (
      // Hidden, not removed, while the code shows: edits, scroll and selection stay.
      <div hidden={settings.code} className="flex min-w-0 flex-col gap-2">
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
        {making !== null ? (
          <p role="status" className="rounded-lg bg-secondary p-4 text-sm">
            Making {making.toLocaleString("en-US")} rows…
          </p>
        ) : null}

        <Coach />
        <div data-ui className="pg-table" {...play.gridEvents}>
          <Grid<Person>
            {...form.gridProps}
            onDataChange={(next: Person[]) => {
              play.dataChanged(form.data, next);
              form.gridProps.onDataChange(next);
            }}
            aria-label="People"
            {...viewProps}
          />
          <StatusBar settings={settings} entries={stateEntries} rowCount={data.length} />
        </div>

        {form.errors.length > 0 ? (
          <div
            onClickCapture={(event) => {
              if ((event.target as Element).closest(".gridly-error-list-item") !== null)
                play.tick("find");
            }}
          >
            <GridErrorList form={form} className="rounded-lg bg-destructive/8 px-3 py-2" />
          </div>
        ) : null}
        <BadPasteWatch form={form} gesture={play.gesture} />
      </div>
    );
  };

  return (
    <Workbench
      settings={(hide) => (
        <SettingsPanel settings={settings} onChange={changeSettings} action={hide} />
      )}
      actions={
        <CodeActions
          settings={settings}
          version={gridlyVersion}
          showCode={settings.code}
          onShowCodeChange={(code) => changeSettings({ code })}
        />
      }
    >
      {settings.code ? <SetupCode settings={settings} /> : null}
      {settings.csv ? (
        <input
          ref={fileInput}
          type="file"
          accept=".csv,text/csv"
          aria-label="Import CSV file"
          hidden
          onClick={(event) => {
            // Lets the same file be chosen again.
            event.currentTarget.value = "";
          }}
          onChange={(event) => void handleImport(event.target.files?.item(0) ?? null)}
        />
      ) : null}
      <FormHost
        key={`form-${dataset}`}
        initialData={rows}
        columns={columns}
        onSubmit={save}
        createRow={createRow}
      >
        {body}
      </FormHost>
    </Workbench>
  );
}
