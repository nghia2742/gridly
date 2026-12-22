"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { Grid, useGridForm } from "@niano/gridly";
import {
  getMemberId,
  memberColumns,
  members,
  startAt,
  type Member,
} from "@/components/docs/demo-members";
import { Keys } from "@/components/docs/docs-page";
import { rowsDiffer, shortcutOf, withTask } from "@/components/docs/gestures";
import { TaskChecklist, type ChecklistTask } from "@/components/docs/task-checklist";
import { TourLayout } from "@/components/docs/tour-layout";
import { LineIcon } from "@/components/line-icon";
import { Button } from "@/components/ui/button";

type Task = "fill" | "undo" | "redo";

const TASKS: ChecklistTask<Task>[] = [
  { id: "fill", title: "Fill down", hint: "Pull the corner of the active cell down" },
  {
    id: "undo",
    title: "Undo the fill",
    hint: (
      <>
        Press <Keys>Ctrl/Cmd + Z</Keys>
      </>
    ),
  },
  {
    id: "redo",
    title: "Redo it",
    hint: (
      <>
        Press <Keys>Ctrl/Cmd + Shift + Z</Keys>
      </>
    ),
  },
];

const start = startAt("m1", "team");

function Tour({ restarted, onRestart }: { restarted: boolean; onRestart: () => void }) {
  const form = useGridForm({ initialData: members, columns: memberColumns, getRowId: getMemberId });
  const [activeCell, setActiveCell] = useState<typeof start.cell | null>(start.cell);
  const [selection, setSelection] = useState(start.selection);
  const [done, setDone] = useState<ReadonlySet<Task>>(new Set());
  /** What the reader's last key or press would do to the data. */
  const gesture = useRef<Task | "other">("other");

  const finishUndo = () => setDone((tasks) => withTask(tasks, "undo", "fill"));
  const finishRedo = () => setDone((tasks) => withTask(tasks, "redo", "undo"));

  const handleKey = (event: KeyboardEvent) => {
    const shortcut = shortcutOf(event);
    gesture.current = shortcut === "undo" || shortcut === "redo" ? shortcut : "other";
  };

  const handleDataChange = (next: Member[]) => {
    const changed = rowsDiffer(form.data, next);
    form.gridProps.onDataChange(next);
    if (!changed) return;
    if (gesture.current === "fill") setDone((tasks) => withTask(tasks, "fill"));
    else if (gesture.current === "undo") finishUndo();
    else if (gesture.current === "redo") finishRedo();
  };

  // The rows of a button's undo or redo arrive through `handleDataChange` too.
  const undo = () => {
    gesture.current = "other";
    if (form.undo().status === "applied") finishUndo();
  };
  const redo = () => {
    gesture.current = "other";
    if (form.redo().status === "applied") finishRedo();
  };

  return (
    <TourLayout
      checklist={
        <TaskChecklist
          tasks={TASKS}
          done={done}
          status={
            done.size === TASKS.length ? "All three done." : `${done.size} of ${TASKS.length} done.`
          }
        />
      }
      grid={
        <div
          data-ui
          className="site-ui-fragment min-w-0 bg-background p-2"
          onKeyDownCapture={handleKey}
          onPointerDownCapture={(event) => {
            const onHandle = (event.target as Element).closest(".gridly-fill-handle") !== null;
            gesture.current = onHandle ? "fill" : "other";
          }}
          onPasteCapture={() => (gesture.current = "other")}
        >
          <Grid<Member>
            {...form.gridProps}
            onDataChange={handleDataChange}
            aria-label="Members to fill"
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
          <Button type="button" variant="secondary" disabled={!form.canRedo} onClick={redo}>
            Redo
          </Button>
          <Button type="button" variant="secondary" autoFocus={restarted} onClick={onRestart}>
            Start over
          </Button>
        </>
      }
    />
  );
}

/** Fill, undo and redo, each ticked when the reader does it. */
export function FillTour() {
  const [run, setRun] = useState(0);
  // A new key mounts a new form, so the old undo history is gone too.
  return <Tour key={run} restarted={run > 0} onRestart={() => setRun(run + 1)} />;
}
