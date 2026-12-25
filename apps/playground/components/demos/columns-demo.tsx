"use client";

import { useState } from "react";
import { Grid, type GridColumnPinningState } from "@niano/gridly";
import { createPeople, peopleColumns } from "@/components/demos/people";
import { TaskChecklist, type ChecklistTask } from "@/components/docs/task-checklist";

const initialPinning: GridColumnPinningState = { left: ["name"], right: ["status"] };
const initiallyPinned = new Set([...initialPinning.left, ...initialPinning.right]);

type TaskId = "resize" | "pin" | "hide";

const tasks: ChecklistTask<TaskId>[] = [
  { id: "resize", title: "Resize a column", hint: "Drag the edge of a header." },
  { id: "pin", title: "Pin another column", hint: "Open the dots, then Left or Right under Pin." },
  { id: "hide", title: "Hide a column", hint: "Open the dots, then Hide column." },
];

/** More columns than fit, with one pinned on each side, and three tasks that tick. */
export function ColumnsDemo() {
  const [rows] = useState(() => createPeople(40));
  const [done, setDone] = useState<ReadonlySet<TaskId>>(new Set());
  const finish = (task: TaskId) => setDone((current) => new Set(current).add(task));

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div data-ui className="site-ui-fragment min-w-0 bg-background p-2">
        <Grid
          data={rows}
          columns={peopleColumns}
          getRowId={(row) => row.id}
          actions={false}
          aria-label="People with pinned columns"
          defaultColumnPinning={initialPinning}
          onColumnSizingChange={() => finish("resize")}
          onColumnPinningChange={({ left, right }) => {
            // Unpinning reports here too; only a newly pinned column counts.
            if ([...left, ...right].some((id) => !initiallyPinned.has(id))) finish("pin");
          }}
          onColumnVisibilityChange={(visibility) => {
            if (Object.values(visibility).includes(false)) finish("hide");
          }}
          className="demo-grid"
        />
      </div>
      <TaskChecklist
        tasks={tasks}
        done={done}
        status={
          done.size === tasks.length ? "All three done." : `${done.size} of ${tasks.length} done.`
        }
      />
    </div>
  );
}
