"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { Grid, useGridForm, type GridCellSelectionState } from "@niano/gridly";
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

type Task = "select" | "copy" | "paste";

const TASKS: ChecklistTask<Task>[] = [
  {
    id: "select",
    title: "Select a range",
    hint: (
      <>
        Drag across cells, or press <Keys>Shift + Arrow keys</Keys>
      </>
    ),
  },
  {
    id: "copy",
    title: "Copy it",
    hint: (
      <>
        Press <Keys>Ctrl/Cmd + C</Keys>
      </>
    ),
  },
  {
    id: "paste",
    title: "Paste it elsewhere",
    hint: (
      <>
        Click another cell, then press <Keys>Ctrl/Cmd + V</Keys>
      </>
    ),
  },
];

const start = startAt("m1", "name");

const isRange = (selection: GridCellSelectionState) =>
  selection.some(
    (range) =>
      range.operation !== "exclude" &&
      (range.anchorRowId !== range.focusRowId || range.anchorColumnId !== range.focusColumnId),
  );

function Tour({ restarted, onRestart }: { restarted: boolean; onRestart: () => void }) {
  const form = useGridForm({ initialData: members, columns: memberColumns, getRowId: getMemberId });
  const [activeCell, setActiveCell] = useState<typeof start.cell | null>(start.cell);
  const [selection, setSelection] = useState(start.selection);
  const [done, setDone] = useState<ReadonlySet<Task>>(new Set());
  /** What the reader's last key, press or paste was. */
  const gesture = useRef<"paste" | "fill" | "other">("other");

  const handleKey = (event: KeyboardEvent) => {
    gesture.current = "other";
    const target = event.target as Element;
    // In an editor or a filter box, the key belongs to the text.
    if (target.closest(".gridly-grid") === null || target.matches("input, select, textarea")) {
      return;
    }
    if (shortcutOf(event) === "copy" && isRange(selection)) {
      setDone((tasks) => withTask(tasks, "copy", "select"));
    }
  };

  const handleSelection = (next: GridCellSelectionState) => {
    setSelection(next);
    // Dragging the fill handle selects cells too, but is not a selection.
    if (gesture.current !== "fill" && isRange(next)) {
      setDone((tasks) => withTask(tasks, "select"));
    }
  };

  const handleDataChange = (next: Member[]) => {
    const changed = rowsDiffer(form.data, next);
    form.gridProps.onDataChange(next);
    if (gesture.current === "paste" && changed) {
      setDone((tasks) => withTask(tasks, "paste", "copy"));
    }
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
          onPasteCapture={(event) => {
            const inEditor = (event.target as Element).closest("[data-gridly-editor]") !== null;
            gesture.current = inEditor ? "other" : "paste";
          }}
        >
          <Grid<Member>
            {...form.gridProps}
            onDataChange={handleDataChange}
            aria-label="Members to copy"
            className="demo-grid"
            height={300}
            activeCell={activeCell}
            onActiveCellChange={setActiveCell}
            cellSelection={selection}
            onCellSelectionChange={handleSelection}
          />
        </div>
      }
      actions={
        <Button type="button" variant="secondary" autoFocus={restarted} onClick={onRestart}>
          <LineIcon name="undo" />
          Start over
        </Button>
      }
    />
  );
}

/** Select, copy and paste, each ticked when the reader does it. */
export function SelectionTour() {
  const [run, setRun] = useState(0);
  // A new key mounts a new form, so the old undo history is gone too.
  return <Tour key={run} restarted={run > 0} onRestart={() => setRun(run + 1)} />;
}
