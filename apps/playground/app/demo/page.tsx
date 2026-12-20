"use client";

import { useState } from "react";
import Link from "next/link";
import { Grid, type GridColumnDef } from "@gridly/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type DemoStatus = "active" | "pending" | "paused";

type DemoUser = {
  id: string;
  name: string;
  email: string;
  age: number;
  status: DemoStatus;
};

function statusForIndex(index: number): DemoStatus {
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

const statuses: DemoStatus[] = ["active", "pending", "paused"];

const columns: GridColumnDef<DemoUser>[] = [
  { id: "name", accessorKey: "name", header: "Name", filterable: true },
  { id: "email", accessorKey: "email", header: "Email", filterable: true },
  { id: "age", accessorKey: "age", header: "Age" },
  {
    id: "status",
    accessorKey: "status",
    header: "Status",
    editable: true,
    validate: (value) =>
      statuses.includes(value as DemoStatus) ? null : "Choose active, pending or paused",
    cell: ({ value }) => {
      const status = value as DemoStatus;
      return (
        <Badge
          variant={status === "active" ? "default" : status === "pending" ? "secondary" : "ghost"}
          className="text-[13px]"
        >
          {status}
        </Badge>
      );
    },
    renderEditor: ({ value, commit }) => {
      const current = typeof value === "string" ? value : "active";
      return (
        <Select
          value={current}
          onValueChange={(next) => {
            if (typeof next === "string") commit(next);
          }}
        >
          <SelectTrigger aria-label="Status editor" className="w-full" size="sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {statuses.map((status) => (
              <SelectItem key={status} value={status}>
                {status}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    },
  },
];

export default function DemoPage() {
  const [rows, setRows] = useState<DemoUser[]>(createRows);
  const [customTheme, setCustomTheme] = useState(false);

  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-2 px-2 pb-2 sm:px-3 sm:pb-3">
      <header className="site-enter grid gap-4 rounded-lg bg-card p-5 sm:p-8 lg:grid-cols-12 lg:items-end">
        <div className="flex flex-col gap-3 lg:col-span-8">
          <h1 className="text-[clamp(2.5rem,5vw,4.5rem)] leading-[0.92] font-bold tracking-[-0.04em]">
            10,000-row virtualized dataset
          </h1>
          <p className="max-w-[60ch] text-[1.0625rem] leading-relaxed text-muted-foreground">
            Only visible rows plus overscan are mounted in the DOM. Status cells use a shadcn Badge
            renderer and a shadcn Select editor while Gridly keeps table semantics, validation and
            the immutable data boundary.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 lg:col-span-4 lg:justify-end">
          <Badge variant="secondary" className="h-7 px-3 text-[13px]">
            10,000 rows
          </Badge>
          <Badge variant="ghost" className="h-7 px-3 text-[13px]">
            virtualized
          </Badge>
        </div>
      </header>

      <section className="site-enter site-enter-delay-1 rounded-lg bg-card p-2 sm:p-3">
        <div className="flex flex-wrap items-end justify-between gap-3 px-2 pt-2 pb-3">
          <div className="flex flex-col gap-1">
            <h2 className="text-2xl font-semibold tracking-[-0.03em]">Virtualized grid</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Sort by header, filter Name or Email, and double-click a Status cell to edit through
              the custom Select editor.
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

      <section className="site-enter site-enter-delay-2 grid gap-2 lg:grid-cols-12">
        <div className="flex flex-col gap-3 rounded-lg bg-secondary p-5 sm:p-8 lg:col-span-7">
          <h2 className="text-[clamp(1.75rem,2.5vw,2.25rem)] leading-tight font-semibold tracking-[-0.02em]">
            What stays in the DOM
          </h2>
          <p className="max-w-[58ch] text-[1.0625rem] leading-relaxed text-muted-foreground">
            Gridly renders only the visible window plus its default overscan of 5 rows above and
            below. Sorting and filtering reorder the final displayed row model while stable row IDs
            keep focus and selection pinned to the same records.
          </p>
        </div>
        <div className="flex flex-col justify-between gap-6 rounded-lg bg-primary p-5 text-primary-foreground sm:p-8 lg:col-span-5">
          <p className="max-w-[34ch] text-[1.0625rem] leading-relaxed text-primary-foreground/85">
            The shadcn/ui components and Tailwind classes in this playground stay in the playground.
            Gridly packages remain independent of both.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/playground"
              className="rounded-sm text-sm font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-foreground"
            >
              Back to playground
            </Link>
            <Link
              href="/docs/theming"
              className="rounded-sm text-sm font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-foreground"
            >
              Theming guide
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
