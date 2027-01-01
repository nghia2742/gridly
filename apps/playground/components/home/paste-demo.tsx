"use client";

// The problem and its solution, side by side: a messy range on the left lands in a real Gridly form on the right.
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type CSSProperties,
} from "react";
import { Grid, useGridForm, type GridCellSelectionState, type GridColumnDef } from "@niano/gridly";

type Item = { id: string; name: string; price: number; stock: number; arrives: string };
const initial: Item[] = [
  { id: "p1", name: "Oak stool", price: 120, stock: 9, arrives: "2026-11-03" },
  { id: "p2", name: "Desk lamp", price: 68, stock: 40, arrives: "2026-11-03" },
  { id: "p3", name: "Wall shelf", price: 54, stock: 12, arrives: "2026-11-10" },
  { id: "p4", name: "Side table", price: 145, stock: 6, arrives: "2026-11-10" },
  { id: "p5", name: "Coat rack", price: 990, stock: 21, arrives: "2026-11-17" },
  { id: "p6", name: "Desk tray", price: 24, stock: 80, arrives: "2026-11-17" },
];
/** Four cells are wrong in ways people really type them; the rest only look different. */
const messy = [
  ["Oak stool", "$129.00", "14", "2027-01-12"],
  ["Desk lamp", "72", "36", "13 Jan 2027"],
  ["Wall shelf", "5O.00", "24", "14/01/2027"],
  ["Side table", "ask Jon", "60", "Jan 15, 2027"],
  ["Coat rack", "$1,088.50", "-4", "30/02/2027"],
  ["Desk tray", "26", "110", "2027/01/18"],
];
const wrong = new Set(["2,1", "3,1", "4,2", "4,3"]);
const price = (x: unknown) =>
  typeof x !== "number" ? "Not a price" : x > 0 ? null : "Price must be more than 0";
const count = (x: unknown) =>
  typeof x !== "number" ? "Not a number" : x >= 0 ? null : "Stock can not be below 0";
/** The four columns always share the width there is, so this table never scrolls. */
const columnsFor = (width: number): GridColumnDef<Item>[] => {
  const narrow = width < 480,
    [a, b, c] = (narrow ? [0.265, 0.275, 0.125] : [0.3, 0.235, 0.195]).map((share) =>
      Math.floor(width * share),
    ) as [number, number, number];
  const shared = {
    minWidth: 30,
    editable: true,
    sortable: width >= 600,
    resizable: false,
  } as const;
  return [
    { ...shared, id: "name", header: "Product", width: a, editor: "text" },
    {
      ...shared,
      id: "price",
      header: "Price",
      width: b,
      editor: "number",
      format: { style: "currency", currency: "USD" },
      validate: price,
    },
    {
      ...shared,
      id: "stock",
      header: narrow ? "Qty" : "Stock",
      width: c,
      editor: "number",
      validate: count,
    },
    { ...shared, id: "arrives", header: "Arrives", width: width - a - b - c, editor: "date" },
  ];
};
const first = { rowId: "p1", columnId: "name" };
const firstSelected: GridCellSelectionState = [
  { anchorRowId: "p1", anchorColumnId: "name", focusRowId: "p1", focusColumnId: "name" },
];
const plural = (x: number, word: string) => `${x} ${word}${x === 1 ? "" : "s"}`;

export function PasteDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(560);
  useLayoutEffect(() => {
    const el = box.current!,
      fit = () => setWidth(Math.floor(el.clientWidth));
    fit();
    const resized = new ResizeObserver(fit);
    resized.observe(el);
    return () => resized.disconnect();
  }, []);
  const columns = useMemo(() => columnsFor(width), [width]);
  const [active, setActive] = useState<typeof first | null>(null);
  const [selection, setSelection] = useState<GridCellSelectionState>([]);
  const [saved, setSaved] = useState<number | null>(null);
  const [pasted, setPasted] = useState(0);
  const [run, setRun] = useState(0);
  const form = useGridForm<Item>({
    initialData: initial,
    columns,
    getRowId: (r) => r.id,
    onSubmit: ({ changedRows }) => {
      setSaved(changedRows.length);
      setActive(null);
      setSelection([]);
    },
  });
  const paste = (byReader: boolean) => {
    setActive(first);
    setSelection(firstSelected);
    setRun((n) => n + 1);
    const cell = box.current?.querySelector<HTMLElement>(
      '[role="row"][aria-rowindex="2"] [role="gridcell"]',
    );
    if (byReader) cell?.focus({ preventScroll: true });
    requestAnimationFrame(() => {
      const data = new DataTransfer();
      data.setData("text/plain", messy.map((r) => r.join("\t")).join("\n"));
      cell?.dispatchEvent(
        new window.ClipboardEvent("paste", {
          clipboardData: data,
          bubbles: true,
          cancelable: true,
        }),
      );
      setTimeout(() => {
        // Left alone if the reader has picked another cell in the meantime.
        setActive((now) => (now === first ? null : now));
        setSelection((now) => (now === firstSelected ? [] : now));
      }, 700);
    });
  };
  // It pastes once by itself, when the reader has had a moment to see the mess.
  const ran = useRef(false),
    latest = useRef(paste);
  useEffect(() => {
    latest.current = paste;
  });
  useEffect(() => {
    const seen = new IntersectionObserver(
      ([e]) => {
        if (!e!.isIntersecting || ran.current) return;
        seen.disconnect();
        timer = setTimeout(() => {
          if (!ran.current && !box.current?.contains(document.activeElement)) latest.current(false);
          ran.current = true;
        }, 1500);
      },
      { threshold: 0.35 },
    );
    let timer: ReturnType<typeof setTimeout>;
    seen.observe(box.current!);
    return () => {
      seen.disconnect();
      clearTimeout(timer);
    };
  }, []);
  const onPaste = (e: ClipboardEvent) => {
    if ((e.target as HTMLElement).closest("input,textarea,[data-gridly-editor]")) return;
    ran.current = true;
    setSaved(null);
    const rows = e.clipboardData
      .getData("text/plain")
      .replace(/\r?\n$/, "")
      .split(/\r?\n/)
      .slice(0, initial.length);
    setPasted(rows.length * Math.min(4, Math.max(...rows.map((r) => r.split("\t").length))));
  };
  const { errors } = form;
  const next = () => {
    const at = errors.findIndex(
        (e) => e.rowId === active?.rowId && e.columnId === active?.columnId,
      ),
      e = errors[(at + 1) % errors.length];
    if (e) form.goToCell({ rowId: e.rowId, columnId: e.columnId });
  };
  const state = errors.length
    ? "wrong"
    : form.isDirty
      ? "clean"
      : saved !== null
        ? "saved"
        : "idle";
  const problem = active
    ? errors.find((e) => e.rowId === active.rowId && e.columnId === active.columnId)?.message
    : undefined;
  return (
    <div className="messy" data-state={state} data-run={run ? (run % 2 ? "a" : "b") : undefined}>
      <div className="messy-from">
        <p className="messy-title">What people paste</p>
        <div className="messy-box">
          <table data-ui className="messy-sheet" key={run}>
            <tbody>
              {messy.map((row, r) => (
                <tr key={r}>
                  {row.map((cell, c) => (
                    <td
                      key={c}
                      data-wrong={wrong.has(`${r},${c}`) || undefined}
                      style={{ "--at": r + c } as CSSProperties}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="messy-bar">
          <p>Prices with a letter O, five ways to write a date, and a day that does not exist.</p>
        </div>
      </div>
      <div className="messy-to">
        <p className="messy-title">What Gridly does with it</p>
        <div ref={box} data-ui onPasteCapture={onPaste} className="messy-grid">
          <Grid<Item>
            key="g"
            {...form.gridProps}
            aria-label="Stock"
            activeCell={active}
            onActiveCellChange={setActive}
            cellSelection={selection}
            onCellSelectionChange={setSelection}
            className="demo-grid"
          />
        </div>
        <div className="messy-bar">
          <p role="status" key={state}>
            {state === "wrong" ? (
              <>
                <b>
                  {pasted ? `${plural(pasted, "cell")} pasted, ` : ""}
                  {errors.length} to fix.
                </b>{" "}
                {problem ? `This one: ${problem}.` : "The rest was read for you."}
              </>
            ) : state === "clean" ? (
              <>
                <b>Every cell is good.</b> Save is open.
              </>
            ) : state === "saved" ? (
              <>
                <b>Saved.</b> Your app got {plural(saved!, "clean row")}.
              </>
            ) : (
              "Your table, before the paste."
            )}
          </p>
          {state === "wrong" ? (
            <button type="button" className="messy-btn" onClick={next}>
              Go to the next one
            </button>
          ) : null}
          {state === "clean" ? (
            <button type="button" className="messy-btn" onClick={() => void form.submit()}>
              Save
            </button>
          ) : null}
          {state === "idle" ? (
            <button type="button" className="messy-btn" onClick={() => paste(true)}>
              Paste it
            </button>
          ) : null}
          {state === "saved" ? (
            <button
              type="button"
              className="messy-btn"
              onClick={() => {
                form.reset(initial);
                setSaved(null);
                setTimeout(() => latest.current(true), 250);
              }}
            >
              Again
            </button>
          ) : null}
          {form.canUndo && state !== "saved" ? (
            <button
              type="button"
              className="messy-btn messy-btn--plain"
              onClick={() => form.undo()}
            >
              Undo
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
