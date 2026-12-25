"use client";

import { Grid, type GridColumnDef } from "@niano/gridly";
import { LineIcon } from "@/components/line-icon";

export type Task = {
  id: string;
  title: string;
  status: string;
  priority: number;
  done: boolean;
};

const tasks: Task[] = [
  { id: "k1", title: "Write the release notes", status: "open", priority: 2, done: false },
  { id: "k2", title: "Review the pull request", status: "in-progress", priority: 1, done: false },
  { id: "k3", title: "Update the docs", status: "done", priority: 3, done: true },
  { id: "k4", title: "Plan the next sprint", status: "open", priority: 2, done: false },
  { id: "k5", title: "Fix the flaky test", status: "in-progress", priority: 1, done: true },
];

export const taskColumns: GridColumnDef<Task>[] = [
  { id: "title", header: "Task", icon: <LineIcon name="edit" />, width: 240, editable: true },
  {
    id: "status",
    header: "Status",
    icon: <LineIcon name="status" />,
    width: 170,
    editable: true,
    editor: "select",
    options: [
      "open",
      { value: "in-progress", label: "In progress" },
      { value: "done", label: "Done" },
    ],
  },
  {
    id: "priority",
    header: "Priority",
    icon: <LineIcon name="score" />,
    width: 150,
    editable: true,
    editor: "select",
    // Numbers are values too; the cell holds 1, 2 or 3.
    options: [
      { value: 1, label: "High" },
      { value: 2, label: "Medium" },
      { value: 3, label: "Low" },
    ],
  },
  {
    id: "done",
    header: "Done",
    icon: <LineIcon name="check" />,
    width: 110,
    editable: true,
    editor: "checkbox",
  },
];

/** A grid with the built-in select and checkbox editors. */
export function ChoiceEditorsDemo() {
  return (
    <div data-ui className="site-ui-fragment min-w-0 p-2 bg-background">
      <Grid<Task>
        data={tasks}
        columns={taskColumns}
        getRowId={(row) => row.id}
        aria-label="Task list"
        className="demo-grid"
        actions={false}
        // Room for the five rows and an open list, without a large empty area.
        height={280}
      />
    </div>
  );
}
