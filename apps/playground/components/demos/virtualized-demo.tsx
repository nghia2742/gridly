"use client";

import { useState } from "react";
import { Grid, type GridColumnDef } from "@gridly/react";
import { rowStatuses, StatusBadge, type RowStatus } from "@/components/demos/status-badge";
import { StatusEditor } from "@/components/demos/status-editor";
import { Button } from "@/components/ui/button";

type DemoUser = {
  id: string;
  name: string;
  email: string;
  age: number;
  status: RowStatus;
};

function statusForIndex(index: number): RowStatus {
  if (index % 3 === 0) return "active";
  if (index % 3 === 1) return "pending";
  return "paused";
}

function createRows(): DemoUser[] {
  return Array.from({ length: 10000 }, (_, index) => ({
    id: `demo-${index}`,
    name: `User ${index}`,
    email: `user${index}@example.com`,
    age: 20 + (index % 50),
    status: statusForIndex(index),
  }));
}

const columns: GridColumnDef<DemoUser>[] = [
  { id: "name", accessorKey: "name", header: "Name", editable: true, filterable: true },
  { id: "email", accessorKey: "email", header: "Email", filterable: true },
  { id: "age", accessorKey: "age", header: "Age", editable: true, editor: "number" },
  {
    id: "status",
    accessorKey: "status",
    header: "Status",
    editable: true,
    validate: (value) =>
      rowStatuses.includes(value as RowStatus) ? null : "Choose active, pending or paused",
    cell: ({ value }) => <StatusBadge status={value as RowStatus} />,
    renderEditor: ({ value, commit, cancel }) => (
      <StatusEditor value={value} commit={commit} cancel={cancel} />
    ),
  },
];

export function VirtualizedDemo() {
  const [rows, setRows] = useState<DemoUser[]>(createRows);
  const [customTheme, setCustomTheme] = useState(false);

  return (
    <section className="site-enter site-enter-delay-1 rounded-lg bg-card p-2 sm:p-3">
      <div className="flex flex-wrap items-end justify-between gap-3 px-2 pt-2 pb-3">
        <div className="flex flex-col gap-1">
          <h2 className="text-2xl font-semibold tracking-[-0.03em]">Virtualized grid</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Select cells across 10,000 rows, copy and paste them, or drag the corner handle to fill
            more rows. Ctrl/Cmd+Z undoes any change. Email is read-only.
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          aria-pressed={customTheme}
          onClick={() => setCustomTheme((active) => !active)}
        >
          {customTheme ? "Use default theme" : "Use custom theme"}
        </Button>
      </div>
      <div data-ui className="site-ui-fragment min-w-0 bg-background p-2">
        <Grid<DemoUser>
          data={rows}
          columns={columns}
          getRowId={(row) => row.id}
          className={customTheme ? "demo-grid demo-grid--custom" : "demo-grid"}
          onDataChange={setRows}
        />
      </div>
    </section>
  );
}
