"use client";

import Link from "next/link";
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Grid, useGridForm, type CellAddress } from "@niano/gridly";
import {
  getMemberId,
  memberColumns,
  members,
  startAt,
  type Member,
} from "@/components/docs/demo-members";
import { Keys } from "@/components/docs/docs-page";
import { shortcutOf } from "@/components/docs/gestures";
import { TaskChecklist, type ChecklistTask } from "@/components/docs/task-checklist";
import { TourLayout } from "@/components/docs/tour-layout";
import { LineIcon } from "@/components/line-icon";
import { Button } from "@/components/ui/button";

const SAMPLE_SCORES = ["71", "84", "90"];

const { cell: firstScore, selection: firstScoreSelected } = startAt("m1", "score");

type Task = "edit" | "fill" | "paste" | "undo";

const TASKS: ChecklistTask<Task>[] = [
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
  const form = useGridForm({ initialData: members, columns: memberColumns, getRowId: getMemberId });
  const [activeCell, setActiveCell] = useState<CellAddress | null>(firstScore);
  const [selection, setSelection] = useState(firstScoreSelected);
  const [done, setDone] = useState<ReadonlySet<Task>>(new Set());
  const [copied, setCopied] = useState<"no" | "yes" | "failed">("no");
  /** What the reader's last key, press or paste would do to the data. */
  const gesture = useRef<Task | "other">("edit");

  const finish = (task: Task) => setDone((tasks) => new Set(tasks).add(task));

  const handleKey = (event: KeyboardEvent) => {
    const shortcut = shortcutOf(event);
    if (shortcut === "undo") gesture.current = "undo";
    // Redo and cut change cells too, but are not one of the tasks.
    else if (shortcut === "redo" || shortcut === "cut") gesture.current = "other";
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

  const next = TASKS.find((task) => !done.has(task.id));

  return (
    <TourLayout
      checklist={
        <TaskChecklist
          tasks={TASKS.map((task) =>
            task.id === "paste"
              ? {
                  ...task,
                  action: (
                    <Button
                      type="button"
                      variant="secondary"
                      className="mt-2"
                      onClick={() => void copySample()}
                    >
                      Copy three scores
                    </Button>
                  ),
                }
              : task,
          )}
          done={done}
          status={
            <>
              {next === undefined
                ? "All four done. "
                : copied === "failed" && !done.has("paste")
                  ? "The browser did not allow copying. Copy cells from any spreadsheet. "
                  : copied === "yes" && !done.has("paste")
                    ? "Copied. Now paste into the grid. "
                    : `${done.size} of ${TASKS.length} done. `}
              {next === undefined ? <Link href="/docs/bulk-edit">Build your own table</Link> : null}
            </>
          }
        />
      }
      grid={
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
      }
      actions={
        <>
          <Button type="button" variant="secondary" disabled={!form.canUndo} onClick={undo}>
            <LineIcon name="undo" />
            Undo
          </Button>
          <Button type="button" variant="secondary" onClick={reset}>
            Start over
          </Button>
        </>
      }
    />
  );
}
