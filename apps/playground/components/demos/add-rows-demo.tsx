"use client";

import { useRef, useState } from "react";
import { Grid, GridErrorList, useGridForm, type GridColumnDef } from "@niano/gridly";
import { wait } from "@/components/demos/form-demo";
import { Button } from "@/components/ui/button";

type Item = { id: string; name: string; stock: number; price: number };

const items: Item[] = [
  { id: "7", name: "Green tea", stock: 120, price: 4.5 },
  { id: "8", name: "Black tea", stock: 80, price: 4 },
  { id: "9", name: "Tea pot", stock: 14, price: 32 },
];

const columns: GridColumnDef<Item>[] = [
  { id: "id", header: "ID", width: 90 },
  {
    id: "name",
    header: "Name",
    width: 180,
    editable: true,
    validate: (value) => (String(value ?? "").trim() === "" ? "Name is required" : null),
  },
  { id: "stock", header: "Stock", width: 110, editable: true, editor: "number" },
  {
    id: "price",
    header: "Price",
    width: 120,
    editable: true,
    editor: "number",
    format: { style: "currency", currency: "USD" },
  },
];

const getRowId = (row: Item) => row.id;

/** Rows that can be added and deleted, with a pretend server that gives them real IDs. */
export function AddRowsDemo() {
  const [message, setMessage] = useState<string | null>(null);
  const temporary = useRef(0);
  const nextId = useRef(10);
  const form = useGridForm<Item>({
    initialData: items,
    columns,
    getRowId,
    createRow: () => ({ id: `new-${++temporary.current}`, name: "", stock: 0, price: 0 }),
    pasteOverflow: "addRows",
    onSubmit: async ({ changedRows, addedRows, deletedRows }) => {
      await wait(400);
      setMessage(
        `The server got ${changedRows.length} changed, ${addedRows.length} added and ${deletedRows.length} deleted.`,
      );
      return {
        ids: Object.fromEntries(addedRows.map((row) => [row.id, String(nextId.current++)])),
      };
    },
  });
  const counts = [
    [form.changes.length, "changed"],
    [form.addedRows.length, "added"],
    [form.deletedRows.length, "deleted"],
  ].filter(([count]) => count !== 0);

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" onClick={() => form.addRows()}>
          Add row
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={!form.canUndo}
          onClick={() => form.undo()}
        >
          Undo
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={form.isSubmitting || !form.isDirty}
          onClick={async () => {
            setMessage(null);
            const outcome = await form.submit();
            if (outcome.status === "blocked") setMessage("Fix the errors first.");
          }}
        >
          {form.isSubmitting ? "Saving…" : "Save"}
        </Button>
        <p role="status" className="text-sm text-muted-foreground">
          {counts.length === 0
            ? (message ?? "No changes")
            : [counts.map((entry) => entry.join(" ")).join(", "), message]
                .filter(Boolean)
                .join(". ")}
        </p>
      </div>
      <div data-ui className="site-ui-fragment min-w-0 bg-background p-2">
        <Grid<Item> {...form.gridProps} aria-label="Items" className="demo-grid" height={260} />
      </div>
      <GridErrorList form={form} className="rounded-lg bg-secondary p-3" />
    </div>
  );
}
