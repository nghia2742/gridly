"use client";

import { useState } from "react";
import { Grid, type GridColumnDef } from "@gridly/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";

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
  { id: "name", accessorKey: "name", header: "Name" },
  { id: "email", accessorKey: "email", header: "Email" },
  { id: "age", accessorKey: "age", header: "Age" },
  {
    id: "status",
    accessorKey: "status",
    header: "Status",
    editable: true,
    cell: ({ value }) => {
      const status = value as DemoStatus;
      return (
        <Badge
          variant={status === "active" ? "default" : status === "pending" ? "secondary" : "outline"}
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
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">shadcn/ui + Gridly</Badge>
          <Badge variant="outline">10,000 rows</Badge>
        </div>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          10,000-row virtualized dataset
        </h1>
        <p className="text-muted-foreground">Only visible rows plus overscan are in the DOM.</p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Virtualized Grid</CardTitle>
          <CardDescription>
            Gridly renders inside a shadcn/ui Card. Theme tokens still control the grid without
            requiring Tailwind.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Grid<DemoUser>
            data={rows}
            columns={columns}
            getRowId={(row) => row.id}
            className={customTheme ? "demo-grid demo-grid--custom" : "demo-grid"}
            onDataChange={setRows}
          />
        </CardContent>
        <CardFooter className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            Status cells use a shadcn Badge renderer and a shadcn Select editor; Card, Button and
            Separator are shadcn/ui Base UI components too.
          </p>
          <Button
            type="button"
            variant={customTheme ? "default" : "outline"}
            aria-pressed={customTheme}
            onClick={() => setCustomTheme((active) => !active)}
          >
            {customTheme ? "Use default theme" : "Use custom theme"}
          </Button>
        </CardFooter>
      </Card>

      <Separator />

      <section className="flex flex-col gap-1 text-sm text-muted-foreground">
        <h2 className="font-heading text-base font-medium text-foreground">Playground-only UI</h2>
        <p>
          Gridly accepts custom cell renderers and editors through column definitions. The shadcn/ui
          components here live in the playground only; Gridly keeps semantic classes and CSS
          variables as its styling contract.
        </p>
      </section>
    </main>
  );
}
