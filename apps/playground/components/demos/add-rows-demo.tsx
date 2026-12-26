"use client";

import { useRef, useState } from "react";
import { Grid, type GridColumnDef } from "@niano/gridly";
import { wait } from "@/components/demos/form-demo";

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

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div data-ui className="site-ui-fragment flex min-w-0 flex-col gap-2 bg-background p-2">
        <Grid<Item>
          data={items}
          columns={columns}
          getRowId={getRowId}
          createRow={() => ({ id: `new-${++temporary.current}`, name: "", stock: 0, price: 0 })}
          pasteOverflow="addRows"
          onSubmit={async ({ changedRows, addedRows, deletedRows }) => {
            await wait(400);
            setMessage(
              `The server got ${changedRows.length} changed, ${addedRows.length} added and ${deletedRows.length} deleted.`,
            );
            return {
              ids: Object.fromEntries(addedRows.map((row) => [row.id, String(nextId.current++)])),
            };
          }}
          aria-label="Items"
          className="demo-grid"
          height={260}
        />
      </div>
      {message !== null ? (
        <p role="status" className="text-sm text-muted-foreground">
          {message}
        </p>
      ) : null}
    </div>
  );
}
