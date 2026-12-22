"use client";

import Link from "next/link";
import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import {
  Grid,
  useGridForm,
  type CellAddress,
  type GridCellSelectionState,
  type GridColumnDef,
} from "@niano/gridly";
import { Keys } from "@/components/docs/docs-page";
import { LineIcon } from "@/components/line-icon";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Member = { id: string; name: string; team: string; score: number };

const members: Member[] = [
  { id: "m1", name: "Maya Chen", team: "Design systems", score: 92 },
  { id: "m2", name: "Jon Bell", team: "Platform", score: 78 },
  { id: "m3", name: "Priya Shah", team: "Data", score: 88 },
  { id: "m4", name: "Luca Rossi", team: "Platform", score: 64 },
  { id: "m5", name: "Noor Haddad", team: "Product", score: 81 },
  { id: "m6", name: "Sam Okafor", team: "Design systems", score: 73 },
  { id: "m7", name: "Elena Voss", team: "Data", score: 95 },
  { id: "m8", name: "Theo Martin", team: "Product", score: 69 },
];

const SAMPLE_SCORES = ["71", "84", "90"];

const columns: GridColumnDef<Member>[] = [
  {
    id: "name",
    header: "Name",
    icon: <LineIcon name="person" />,
    width: 150,
    editable: true,
    filterable: true,
  },
  {
    id: "team",
    header: "Team",
    icon: <LineIcon name="team" />,
    width: 150,
    editable: true,
    filterable: true,
  },
  {
    id: "score",
    header: "Score",
    icon: <LineIcon name="score" />,
    width: 120,
    editable: true,
    editor: "number",
    cell: ({ value }) => <span className="block text-right tabular-nums">{String(value)}</span>,
  },
];

const getRowId = (row: Member) => row.id;

const firstScore: CellAddress = { rowId: "m1", columnId: "score" };
const firstScoreSelected: GridCellSelectionState = [
  { anchorRowId: "m1", anchorColumnId: "score", focusRowId: "m1", focusColumnId: "score" },
];

type Task = "edit" | "fill" | "paste" | "undo";

const TASKS: Array<{ id: Task; title: string; hint: ReactNode }> = [
  {
    id: "edit",
    title: "Change a score",
    hint: (
      <>
        Double-click it, or press <Keys>F2</Keys>
      </>
    ),
  },
  { id: "fill", title: "Drag to fill", hint: "Pull the corner of the active cell down" },
  {
    id: "paste",
    title: "Paste from a spreadsheet",
    hint: (
      <>
        Copy the sample, then press <Keys>Ctrl/Cmd + V</Keys>
      </>
    ),
  },
  {
    id: "undo",
    title: "Take it back",
    hint: (
      <>
        <Keys>Ctrl/Cmd + Z</Keys>, one step per action
      </>
    ),
  },
];

/** A live grid with four things to do; each one ticks when the reader does it. */
export function FirstEdits() {
  const form = useGridForm({ initialData: members, columns, getRowId });
  const [activeCell, setActiveCell] = useState<CellAddress | null>(firstScore);
  const [selection, setSelection] = useState(firstScoreSelected);
  const [done, setDone] = useState<ReadonlySet<Task>>(new Set());
  const [copied, setCopied] = useState<"no" | "yes" | "failed">("no");
  /** What the reader's last key, press or paste would do to the data. */
  const gesture = useRef<Task | "other">("edit");

  const finish = (task: Task) => setDone((tasks) => new Set(tasks).add(task));

  const handleKey = (event: KeyboardEvent) => {
    const key = event.key.toLowerCase();
    const command = event.ctrlKey || event.metaKey;
    if (command && key === "z" && !event.shiftKey) gesture.current = "undo";
    // Redo and cut change cells too, but are not one of the tasks.
    else if (command && ["z", "y", "x"].includes(key)) gesture.current = "other";
    else gesture.current = "edit";
  };

  const handlePointer = (event: PointerEvent) => {
    const onHandle = (event.target as Element).closest(".gridly-fill-handle") !== null;
    gesture.current = onHandle ? "fill" : "edit";
  };

  const handleDataChange = (next: Member[]) => {
    form.gridProps.onDataChange(next);
    if (gesture.current !== "other") finish(gesture.current);
  };

  const copySample = async () => {
    try {
      await navigator.clipboard.writeText(SAMPLE_SCORES.join("\n"));
    } catch {
      setCopied("failed");
      return;
    }
    setCopied("yes");
    // Ready to paste: the first score takes the focus.
    setSelection(firstScoreSelected);
    setActiveCell(firstScore);
    form.goToCell(firstScore);
  };

  const undo = () => {
    // The undone rows arrive through `handleDataChange` as well.
    gesture.current = "other";
    if (form.undo().status === "applied") finish("undo");
  };

  const reset = () => {
    form.reset();
    setDone(new Set());
    setCopied("no");
    setActiveCell(firstScore);
    setSelection(firstScoreSelected);
  };

  const next = TASKS.find((task) => !done.has(task.id))?.id;

  return (
    <div className="@container mt-2">
      <div className="grid items-start gap-x-6 gap-y-4 @3xl:grid-cols-[260px_minmax(0,1fr)]">
        <div className="flex flex-col gap-3">
          <ol className="flex flex-col gap-1">
            {TASKS.map((task) => {
              const finished = done.has(task.id);
              return (
                <li
                  key={task.id}
                  aria-current={task.id === next ? "step" : undefined}
                  className={cn(
                    "flex gap-3 rounded-md px-3 py-2.5 transition-colors",
                    task.id === next && "bg-primary/10",
                  )}
                >
                  <span
                    data-done={finished || undefined}
                    className="mt-0.5 grid size-5 shrink-0 place-items-center border-[1.5px] border-primary transition-colors data-done:bg-primary"
                  >
                    {finished ? (
                      <LineIcon name="active" className="text-primary-foreground" />
                    ) : null}
                    <span className="sr-only">{finished ? "Done:" : "To do:"}</span>
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold">{task.title}</p>
                    <p className="text-sm text-muted-foreground">{task.hint}</p>
                    {task.id === "paste" ? (
                      <Button
                        type="button"
                        variant="secondary"
                        className="mt-2"
                        onClick={() => void copySample()}
                      >
                        Copy three scores
                      </Button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
          <p role="status" className="px-3 text-sm text-muted-foreground">
            {next === undefined
              ? "All four done. "
              : copied === "failed" && !done.has("paste")
                ? "The browser did not allow copying. Copy cells from any spreadsheet. "
                : copied === "yes" && !done.has("paste")
                  ? "Copied. Now paste into the grid. "
                  : `${done.size} of ${TASKS.length} done. `}
            {next === undefined ? <Link href="/docs/bulk-edit">Build your own table</Link> : null}
          </p>
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <div
            data-ui
            className="site-ui-fragment min-w-0 bg-background p-2"
            onKeyDownCapture={handleKey}
            onPointerDownCapture={handlePointer}
            onPasteCapture={() => (gesture.current = "paste")}
          >
            <Grid<Member>
              {...form.gridProps}
              onDataChange={handleDataChange}
              aria-label="Member scores"
              className="demo-grid"
              height={300}
              activeCell={activeCell}
              onActiveCellChange={setActiveCell}
              cellSelection={selection}
              onCellSelectionChange={setSelection}
            />
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="secondary" disabled={!form.canUndo} onClick={undo}>
              <LineIcon name="undo" />
              Undo
            </Button>
            <Button type="button" variant="secondary" onClick={reset}>
              Start over
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
