// The Code tab of each live demo in the docs: the short way to build what the
// demo shows. Change a demo and its sample together.

export const firstEditsCode = `"use client";

import { Grid, type GridColumnDef } from "@niano/gridly";

type Member = { id: string; name: string; team: string; score: number };

const columns: GridColumnDef<Member>[] = [
  { id: "name", header: "Name", editable: true, filterable: true },
  { id: "team", header: "Team", editable: true, filterable: true },
  { id: "score", header: "Score", editable: true, editor: "number" },
];

export function Scores({ members }: { members: Member[] }) {
  return (
    <Grid
      data={members}
      columns={columns}
      getRowId={(row) => row.id}
      toolbar={["undo", "redo"]}
      height={300}
    />
  );
}`;

export const directoryCode = `"use client";

import { Grid, type GridColumnDef } from "@niano/gridly";

type Member = {
  id: string;
  name: string;
  team: string;
  score: number;
  status: string;
};

const columns: GridColumnDef<Member>[] = [
  {
    id: "name",
    header: "Name",
    editable: true,
    filterable: true,
    validate: (value) =>
      String(value ?? "").trim().length >= 2
        ? null
        : "Name must be at least 2 characters",
  },
  { id: "team", header: "Team", editable: true, filterable: true },
  { id: "score", header: "Score", editable: true, editor: "number" },
  {
    id: "status",
    header: "Status",
    editable: true,
    editor: "select",
    options: ["active", "pending", "paused"],
  },
];

export function Directory({ members }: { members: Member[] }) {
  return (
    <Grid
      data={members}
      columns={columns}
      getRowId={(row) => row.id}
      actions={false}
    />
  );
}`;

export const editingCode = `"use client";

import { Grid, type GridColumnDef } from "@niano/gridly";

type Member = {
  id: string;
  name: string;
  team: string;
  score: number;
  status: string;
};

const columns: GridColumnDef<Member>[] = [
  {
    id: "name",
    header: "Name",
    editable: true,
    filterable: true,
    validate: (value) =>
      String(value ?? "").trim().length >= 2
        ? null
        : "Name must be at least 2 characters",
  },
  { id: "team", header: "Team", editable: true, filterable: true },
  { id: "score", header: "Score", editable: true, editor: "number" },
  {
    id: "status",
    header: "Status",
    editable: true,
    editor: "select",
    options: ["active", "pending", "paused"],
  },
];

export function Directory({ members }: { members: Member[] }) {
  return (
    <Grid
      data={members}
      columns={columns}
      getRowId={(row) => row.id}
      onSubmit={({ changedRows }) => console.log(changedRows)} // your API call
    />
  );
}`;

export const namedDirectoryCode = `"use client";

import { Grid, type GridColumnDef } from "@niano/gridly";

type Member = { id: string; name: string; team: string; score: number };

const columns: GridColumnDef<Member>[] = [
  { id: "name", header: "Name", editable: true, filterable: true },
  { id: "team", header: "Team", editable: true, filterable: true },
  { id: "score", header: "Score", editable: true, editor: "number" },
];

export function Directory({ members }: { members: Member[] }) {
  return (
    <Grid
      aria-label="Member directory"
      data={members}
      columns={columns}
      getRowId={(row) => row.id}
      actions={false}
    />
  );
}`;

export const statusCellCode = `"use client";

import { Grid, type GridColumnDef } from "@niano/gridly";

type Member = { id: string; name: string; status: string };

const columns: GridColumnDef<Member>[] = [
  { id: "name", header: "Name", editable: true },
  {
    id: "status",
    header: "Status",
    editable: true,
    // Your own look at rest.
    cell: ({ value }) => (
      <span className={\`badge \${value}\`}>{String(value)}</span>
    ),
    // Your own editor. commit runs the column's rules.
    renderEditor: ({ value, commit, cancel }) => (
      <select
        aria-label="Status"
        autoFocus
        defaultValue={String(value)}
        onChange={(event) => commit(event.target.value)}
        onBlur={cancel}
      >
        <option>active</option>
        <option>pending</option>
        <option>paused</option>
      </select>
    ),
  },
];

export function Members({ members }: { members: Member[] }) {
  return <Grid data={members} columns={columns} getRowId={(row) => row.id} />;
}`;

export const themedGridCode = `"use client";

import { useState } from "react";
import { Grid, type GridColumnDef } from "@niano/gridly";
import "@niano/gridly-themes/styles.css";
import "./my-grid.css";

type Member = { id: string; name: string; team: string };

const columns: GridColumnDef<Member>[] = [
  { id: "name", header: "Name", editable: true },
  { id: "team", header: "Team", editable: true },
];

export function ThemedGrid({ rows }: { rows: Member[] }) {
  const [custom, setCustom] = useState(false);
  return (
    <>
      <button aria-pressed={custom} onClick={() => setCustom(!custom)}>
        Use custom theme
      </button>
      <Grid
        className={custom ? "my-grid" : ""}
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        actions={false}
      />
    </>
  );
}`;

export const themeCssCode = `.my-grid {
  --gridly-color-bg: #f3fbf7;
  --gridly-color-text: #0f2a22;
  --gridly-color-header-bg: #ccfbf1;
  --gridly-color-header-text: #0f2a22;
  --gridly-color-selection-bg: #99f6e4;
  --gridly-color-active-ring: #0f766e;
  --gridly-spacing-cell-x: 1rem;
  --gridly-border-radius: 8px;
}`;

export const colorModeGridCode = `"use client";

import { useState } from "react";
import { Grid, type GridColumnDef } from "@niano/gridly";
import "@niano/gridly-themes/styles.css";

type Member = { id: string; name: string };

const columns: GridColumnDef<Member>[] = [{ id: "name", header: "Name" }];

export function ModeGrid({ rows }: { rows: Member[] }) {
  // undefined follows the page.
  const [mode, setMode] = useState<"light" | "dark">();
  return (
    <>
      <button onClick={() => setMode(undefined)}>Follow page</button>
      <button onClick={() => setMode("light")}>Light</button>
      <button onClick={() => setMode("dark")}>Dark</button>
      <div data-gridly-theme={mode}>
        <Grid data={rows} columns={columns} getRowId={(row) => row.id} />
      </div>
    </>
  );
}`;

export const controlledCode = `"use client";

import { useState } from "react";
import {
  Grid,
  type CellAddress,
  type GridCellSelectionState,
  type GridColumnDef,
  type GridColumnFiltersState,
  type GridSortingState,
} from "@niano/gridly";

type Member = { id: string; name: string };

const columns: GridColumnDef<Member>[] = [
  { id: "name", header: "Name", filterable: true },
];

export function MembersGrid({ rows }: { rows: Member[] }) {
  const [sorting, setSorting] = useState<GridSortingState>([]);
  const [filters, setFilters] = useState<GridColumnFiltersState>([]);
  const [activeCell, setActiveCell] = useState<CellAddress | null>(null);
  const [selection, setSelection] = useState<GridCellSelectionState>([]);

  return (
    <>
      <Grid
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        sorting={sorting}
        onSortingChange={setSorting}
        columnFilters={filters}
        onColumnFiltersChange={setFilters}
        activeCell={activeCell}
        onActiveCellChange={setActiveCell}
        cellSelection={selection}
        onCellSelectionChange={setSelection}
      />
      <pre>{JSON.stringify({ activeCell, selection, sorting, filters })}</pre>
    </>
  );
}`;

export const addRowsCode = `"use client";

import { Grid, type GridColumnDef } from "@niano/gridly";

type Item = { id: string; name: string; stock: number };

const columns: GridColumnDef<Item>[] = [
  {
    id: "name",
    header: "Name",
    editable: true,
    required: true,
  },
  { id: "stock", header: "Stock", editable: true, editor: "number" },
];

export function Items({ items }: { items: Item[] }) {
  return (
    <Grid
      data={items}
      columns={columns}
      getRowId={(row) => row.id}
      // A new row, with an ID that no other row has.
      createRow={() => ({ id: crypto.randomUUID(), name: "", stock: 0 })}
      pasteOverflow="addRows"
      onSubmit={({ changedRows, addedRows, deletedRows }) => {
        console.log(changedRows, addedRows, deletedRows); // your API call
      }}
    />
  );
}`;

export const filterCode = `"use client";

import { useState } from "react";
import {
  Grid,
  type GridColumnDef,
  type GridColumnFiltersState,
  type GridSortingState,
} from "@niano/gridly";

type Order = { id: string; status: string; price: number };

const columns: GridColumnDef<Order>[] = [
  {
    id: "status",
    header: "Status",
    filterable: true,
    editor: "select",
    options: ["open", "paid", "late"],
  },
  { id: "price", header: "Price", filterable: true, editor: "number" },
];

export function Orders({ orders }: { orders: Order[] }) {
  const [sorting, setSorting] = useState<GridSortingState>([]);
  const [filters, setFilters] = useState<GridColumnFiltersState>([]);
  const unpaid = () =>
    setFilters([
      { id: "price", value: { operator: "greaterThan", value: 90 } },
      { id: "status", value: { operator: "anyOf", values: ["open", "late"] } },
    ]);

  return (
    <>
      <button onClick={unpaid}>Unpaid over $90</button>
      <Grid
        data={orders}
        columns={columns}
        getRowId={(row) => row.id}
        sorting={sorting}
        onSortingChange={setSorting}
        columnFilters={filters}
        onColumnFiltersChange={setFilters}
      />
    </>
  );
}`;

export const savingCode = `"use client";

import { Grid, type GridColumnDef } from "@niano/gridly";

type Product = { id: string; name: string; price: number };

const columns: GridColumnDef<Product>[] = [
  { id: "name", header: "Name", editable: true },
  { id: "price", header: "Price", editable: true, editor: "number" },
];

export function Products({ products }: { products: Product[] }) {
  return (
    <Grid
      data={products}
      columns={columns}
      getRowId={(row) => row.id}
      persistDraft={{ key: "products" }} // keeps the draft over a reload
      onSubmit={async ({ changedRows }) => {
        const response = await fetch("/api/products", {
          method: "PATCH",
          body: JSON.stringify(changedRows),
        });
        if (!response.ok) throw new Error("Save failed");
        // [{ rowId: "r2", columnId: "price", message: "Up to $100" },
        //  { rowId: "r4", message: "Someone is counting this product" }]
        const { errors } = await response.json();
        return { errors, saved: "others" };
      }}
    />
  );
}`;

export const rowSelectionCode = `"use client";

import { Grid, type GridColumnDef } from "@niano/gridly";

type Order = { id: string; customer: string; price: number };

const columns: GridColumnDef<Order>[] = [
  { id: "customer", header: "Customer", editable: true, summary: "count" },
  {
    id: "price",
    header: "Price",
    editable: true,
    editor: "number",
    group: "Amount",
    summary: "sum",
  },
];

export function Orders({ orders }: { orders: Order[] }) {
  return (
    <Grid
      data={orders}
      columns={columns}
      getRowId={(row) => row.id}
      selectableRows // the bar offers Delete for the ticked rows
      onSubmit={({ deletedRows }) => console.log(deletedRows)} // your API call
    />
  );
}`;

export const translationCode = `"use client";

import {
  Grid,
  type GridColumnDef,
  type GridLabelOverrides,
} from "@niano/gridly";

// Outside the component, so it stays the same object.
const vietnamese: GridLabelOverrides = {
  menu: { hide: "Ẩn cột", pin: "Ghim" },
  form: {
    save: "Lưu",
    discard: "Bỏ",
    // A text with a value in it is a function.
    changedCells: (count) => \`\${count} ô đã sửa\`,
  },
  cells: { invalidNumber: "Số không hợp lệ" },
};

type Order = { id: string; customer: string; price: number };

const columns: GridColumnDef<Order>[] = [
  { id: "customer", header: "Khách hàng", editable: true },
  {
    id: "price",
    header: "Giá",
    editable: true,
    editor: "number",
    locale: "vi-VN",
  },
];

export function Orders({ orders }: { orders: Order[] }) {
  return (
    <Grid
      labels={vietnamese}
      data={orders}
      columns={columns}
      getRowId={(row) => row.id}
    />
  );
}`;

export const errorFormCode = `"use client";

import { Grid, type GridColumnDef } from "@niano/gridly";

type Product = { id: string; stock: number; price: number };

const columns: GridColumnDef<Product>[] = [
  { id: "stock", header: "Stock", editable: true, editor: "number" },
  { id: "price", header: "Price", editable: true, editor: "number" },
];

export function ProductForm({ products }: { products: Product[] }) {
  return (
    <Grid
      data={products}
      columns={columns}
      getRowId={(row) => row.id}
      // Cells the server refuses come back as errors.
      onSubmit={({ changedRows }) => ({
        errors: changedRows
          .filter((row) => row.price > 100)
          .map((row) => ({
            rowId: row.id,
            columnId: "price",
            message: "Up to $100",
          })),
      })}
    />
  );
}`;

export const bulkEditCode = `"use client";

import { Grid } from "@niano/gridly";
import { checkSkus } from "./check-skus";
import { columns, getRowId, type Product } from "./columns";

const checkedColumns = columns.map((column) =>
  column.id === "sku" ? { ...column, validateAsync: checkSkus } : column,
);

export function ProductTable({ products }: { products: Product[] }) {
  return (
    <Grid
      data={products}
      columns={checkedColumns}
      getRowId={getRowId}
      onSubmit={({ changedRows }) => console.log(changedRows)} // your API call
    />
  );
}`;

export const heightSwitchCode = `"use client";

import { useState } from "react";
import { Grid, type GridColumnDef } from "@niano/gridly";

type Person = { id: string; name: string };

const columns: GridColumnDef<Person>[] = [{ id: "name", header: "Name" }];

export function People({ people }: { people: Person[] }) {
  const [height, setHeight] = useState("400px");
  return (
    <>
      <select
        value={height}
        onChange={(event) => setHeight(event.target.value)}
      >
        <option>240px</option>
        <option>50vh</option>
        <option>400px</option>
      </select>
      <Grid
        data={people}
        columns={columns}
        getRowId={(row) => row.id}
        height={height}
      />
    </>
  );
}`;

export const loadingCode = `"use client";

import { Grid, type GridColumnDef } from "@niano/gridly";

type Order = { id: string; customer: string };

const columns: GridColumnDef<Order>[] = [
  { id: "customer", header: "Customer" },
];

// orders is undefined until they arrive.
export function Orders({ orders }: { orders: Order[] | undefined }) {
  return (
    <Grid
      data={orders ?? []}
      columns={columns}
      getRowId={(row) => row.id}
      loading={orders === undefined}
      emptyState={<p>No orders yet.</p>}
    />
  );
}`;

export const csvDemoCode = `"use client";

import { useState } from "react";
import {
  csvParsers,
  exportCsv,
  importCsv,
  type GridColumnDef,
} from "@niano/gridly";

type Member = { id: string; name: string; score: number; active: boolean };

const columns: GridColumnDef<Member>[] = [
  { id: "name", header: "Name" },
  { id: "score", header: "Score", editor: "number" },
  { id: "active", header: "Active" },
];

export function CsvTools({ members }: { members: Member[] }) {
  const [text, setText] = useState("");
  const read = async (file: File) => {
    const result = importCsv(await file.text(), columns, {
      hasHeaderRow: true,
      parsers: { active: csvParsers.boolean },
    });
    setText(JSON.stringify(result, null, 2));
  };

  return (
    <>
      <button onClick={() => setText(exportCsv(members, columns))}>
        Export CSV
      </button>
      <input
        type="file"
        accept=".csv"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void read(file);
        }}
      />
      <pre>{text}</pre>
    </>
  );
}`;

export const choiceCode = `"use client";

import { Grid, type GridColumnDef } from "@niano/gridly";

type Task = {
  id: string;
  title: string;
  status: string;
  priority: number;
  done: boolean;
};

const columns: GridColumnDef<Task>[] = [
  { id: "title", header: "Task", editable: true },
  {
    id: "status",
    header: "Status",
    editable: true,
    editor: "select",
    // A string is its own label; { value, label } shows another text.
    options: ["open", { value: "in-progress", label: "In progress" }, "done"],
  },
  {
    id: "priority",
    header: "Priority",
    editable: true,
    editor: "select",
    // Numbers are values too: the cell holds 1, 2 or 3, never the label.
    options: [
      { value: 1, label: "High" },
      { value: 2, label: "Medium" },
      { value: 3, label: "Low" },
    ],
  },
  { id: "done", header: "Done", editable: true, editor: "checkbox" },
];

export function Tasks({ tasks }: { tasks: Task[] }) {
  return (
    <Grid
      data={tasks}
      columns={columns}
      getRowId={(row) => row.id}
      actions={false}
    />
  );
}`;

export const serverDataCode = `"use client";

import { Grid, useGridServerData, type GridColumnDef } from "@niano/gridly";

type Order = { id: string; customer: string; price: number };

const columns: GridColumnDef<Order>[] = [
  { id: "customer", header: "Customer", editable: true, filterable: true },
  {
    id: "price",
    header: "Price",
    editable: true,
    editor: "number",
    summary: "sum",
  },
];

export function Orders() {
  const orders = useGridServerData<Order>({
    getRowId: (row) => row.id,
    getRows: async ({ signal, ...query }) => {
      const response = await fetch("/api/orders/search", {
        method: "POST",
        body: JSON.stringify(query), // start, end, sorting, filters
        signal,
      });
      if (!response.ok) throw new Error("Could not load");
      return response.json(); // { rows, rowCount }
    },
  });

  return (
    <>
      <button onClick={orders.refresh}>Load again</button>
      <Grid
        {...orders.gridProps}
        columns={columns}
        onSubmit={({ changedRows }) => console.log(changedRows)} // your API call
      />
    </>
  );
}`;

export const fillCode = `"use client";

import { Grid, type GridColumnDef } from "@niano/gridly";

type Member = { id: string; team: string; score: number };

const columns: GridColumnDef<Member>[] = [
  { id: "team", header: "Team", editable: true },
  { id: "score", header: "Score", editable: true, editor: "number" },
];

export function Members({ members }: { members: Member[] }) {
  return (
    <Grid
      data={members}
      columns={columns}
      getRowId={(row) => row.id}
      // Fill, Ctrl/Cmd + Z and Ctrl/Cmd + Shift + Z work by themselves.
      toolbar={["undo", "redo"]}
    />
  );
}`;

export const columnsDemoCode = `"use client";

import { Grid, type GridColumnDef } from "@niano/gridly";

type Person = { id: string; name: string; team: string; status: string };

const columns: GridColumnDef<Person>[] = [
  { id: "name", header: "Name", width: 220 },
  { id: "team", header: "Team", width: 320 },
  { id: "status", header: "Status", width: 140 },
];

export function People({ people }: { people: Person[] }) {
  return (
    <Grid
      data={people}
      columns={columns}
      getRowId={(row) => row.id}
      defaultColumnPinning={{ left: ["name"], right: ["status"] }}
      onColumnSizingChange={(widths) => console.log(widths)}
      onColumnVisibilityChange={(visibility) => console.log(visibility)}
    />
  );
}`;

export const cellTypesCode = `"use client";

import { Grid, type GridColumnDef } from "@niano/gridly";

type Row = { id: string; [field: string]: unknown };

const options = [
  { value: "design", label: "Design" },
  { value: "sales", label: "Sales" },
];

const people = [
  { id: "u1", name: "Maya Chen" },
  { id: "u2", name: "Luis Ortiz" },
];

const columns: GridColumnDef<Row>[] = [
  { id: "name", header: "Name", editable: true }, // text
  { id: "score", header: "Score", editable: true, editor: "number" },
  { id: "team", header: "Team", editable: true, editor: "select", options },
  { id: "active", header: "Active", editable: true, editor: "checkbox" },
  { id: "due", header: "Date", editable: true, editor: "date" },
  { id: "starts", header: "Date and time", editable: true, editor: "datetime" },
  { id: "price", header: "Currency", editable: true, editor: "number",
    format: { style: "currency", currency: "USD" } },
  { id: "share", header: "Percent", editable: true, editor: "number",
    format: { style: "percent" } },
  { id: "teams", header: "Multi-select", editable: true,
    editor: "multiselect", options },
  { id: "city", header: "Searchable", editable: true,
    editor: "select", searchable: true, options },
  { id: "notes", header: "Long text", editable: true, editor: "longtext" },
  { id: "site", header: "Link", editable: true, editor: "link" },
  { id: "email", header: "Email", editable: true, editor: "email" },
  { id: "time", header: "Time", editable: true, editor: "time" },
  { id: "phone", header: "Phone", editable: true, editor: { type: "phone", country: "US" } },
  { id: "spent", header: "Duration", editable: true, editor: "duration" },
  { id: "stars", header: "Rating", editable: true, editor: "rating" },
  { id: "owner", header: "Person", editable: true, editor: { type: "person", people } },
  { id: "files", header: "File", editable: true, editor: "file" },
];

export function AllTypes({ rows }: { rows: Row[] }) {
  return <Grid data={rows} columns={columns} getRowId={(row) => row.id} />;
}`;

export const selectionDemoCode = `"use client";

import { Grid, type GridColumnDef } from "@niano/gridly";

type Member = { id: string; name: string; score: number };

const columns: GridColumnDef<Member>[] = [
  { id: "name", header: "Name", editable: true },
  { id: "score", header: "Score", editable: true, editor: "number" },
];

export function Members({ members }: { members: Member[] }) {
  // Selecting, copy, cut and paste need no code. editable allows cut and paste.
  return (
    <Grid
      data={members}
      columns={columns}
      getRowId={(row) => row.id}
      toolbar={["undo", "redo"]}
    />
  );
}`;

export const moveKeysCode = `"use client";

import { Grid, type GridColumnDef } from "@niano/gridly";

type Person = { id: string; name: string; city: string };

const columns: GridColumnDef<Person>[] = [
  { id: "name", header: "Name" },
  { id: "city", header: "City" },
];

export function People({ people }: { people: Person[] }) {
  // Every key that moves and selects works with no extra props.
  // selectableRows adds the checkboxes that Shift + Space ticks.
  return <Grid data={people} columns={columns} getRowId={(row) => row.id} selectableRows />;
}`;

export const editKeysCode = `"use client";

import { Grid, type GridColumnDef } from "@niano/gridly";

type Task = { id: string; title: string; notes: string; tags: string[]; done: boolean; link: string };

const columns: GridColumnDef<Task>[] = [
  { id: "id", header: "ID" }, // not editable, so Delete and paste skip it
  { id: "title", header: "Task", editable: true },
  // Alt + Enter starts a new line.
  { id: "notes", header: "Notes", editable: true, editor: "longtext" },
  // A list of choices: arrows highlight, Space ticks, Enter saves.
  { id: "tags", header: "Tags", editable: true, editor: "multiselect", options: ["Docs", "Bug"] },
  // Space ticks it.
  { id: "done", header: "Done", editable: true, editor: "checkbox" },
  // Ctrl/Cmd + Enter opens the address.
  { id: "link", header: "Link", editable: true, editor: "link" },
];

export function Tasks({ tasks }: { tasks: Task[] }) {
  return (
    <Grid
      data={tasks}
      columns={columns}
      getRowId={(row) => row.id}
      onSubmit={({ changedRows }) => console.log(changedRows)} // your API call
      // With createRow, the Shift + F10 menu also inserts and deletes rows.
      createRow={() => ({ id: crypto.randomUUID(), title: "", notes: "", tags: [], done: false, link: "" })}
    />
  );
}`;

export const clipboardKeysCode = `"use client";

import { Grid, type GridColumnDef } from "@niano/gridly";

type Member = { id: string; name: string; team: string };

// Copy works everywhere. Cut, paste, undo and redo need editable columns.
const columns: GridColumnDef<Member>[] = [
  { id: "name", header: "Name", editable: true },
  { id: "team", header: "Team", editable: true },
];

export function Members({ members }: { members: Member[] }) {
  return <Grid data={members} columns={columns} getRowId={(row) => row.id} onSubmit={() => {}} />;
}`;

export const findKeysCode = `"use client";

import { Grid, type GridColumnDef } from "@niano/gridly";

type Member = { id: string; name: string; team: string };

const columns: GridColumnDef<Member>[] = [
  { id: "name", header: "Name", editable: true },
  { id: "team", header: "Team", editable: true },
];

export function Members({ members }: { members: Member[] }) {
  // Ctrl/Cmd + F is on by default. find={false} leaves it to the browser.
  return <Grid data={members} columns={columns} getRowId={(row) => row.id} onSubmit={() => {}} />;
}`;

export const headerKeysCode = `"use client";

import { Grid, type GridColumnDef } from "@niano/gridly";

type Member = { id: string; name: string; team: string };

// Sorting and the column menu are on by default. filterable adds a filter to the menu.
const columns: GridColumnDef<Member>[] = [
  { id: "name", header: "Name", filterable: true },
  { id: "team", header: "Team", filterable: true },
];

export function Members({ members }: { members: Member[] }) {
  return <Grid data={members} columns={columns} getRowId={(row) => row.id} />;
}`;

export const findCode = `"use client";

import { Grid, type GridColumnDef } from "@niano/gridly";

type Order = { id: string; customer: string; status: string; price: number };

const columns: GridColumnDef<Order>[] = [
  { id: "customer", header: "Customer", editable: true },
  {
    id: "status",
    header: "Status",
    editable: true,
    editor: "select",
    options: ["open", "paid", "late"],
  },
  { id: "price", header: "Price", editable: true, editor: "number" },
];

export function Orders({ orders }: { orders: Order[] }) {
  // Ctrl/Cmd + F works by itself. Editable columns add Replace.
  return <Grid data={orders} columns={columns} getRowId={(row) => row.id} />;
}`;

export const totalsDemoCode = `"use client";

import { Grid, type GridColumnDef } from "@niano/gridly";

type Order = { id: string; customer: string; status: string; price: number };

const columns: GridColumnDef<Order>[] = [
  { id: "customer", header: "Customer", summary: "count" },
  {
    id: "status",
    header: "Status",
    // Your own total. It gets the rows the filters leave.
    summary: (rows: Order[]) =>
      \`\${rows.filter((row) => row.status === "late").length} late\`,
  },
  {
    id: "price",
    header: "Price",
    editable: true,
    editor: "number",
    format: { style: "currency", currency: "USD" },
    summary: "sum",
  },
];

export function Orders({ orders }: { orders: Order[] }) {
  return <Grid data={orders} columns={columns} getRowId={(row) => row.id} />;
}`;

export const paginationCode = `"use client";

import { Grid, type GridColumnDef } from "@niano/gridly";

type Order = { id: string; customer: string; price: number };

const columns: GridColumnDef<Order>[] = [
  { id: "customer", header: "Customer", editable: true },
  { id: "price", header: "Price", editable: true, editor: "number" },
];

export function Orders({ orders }: { orders: Order[] }) {
  return (
    <Grid
      data={orders}
      columns={columns}
      getRowId={(row) => row.id}
      defaultPagination={{ pageIndex: 0, pageSize: 10 }}
      pageSizeOptions={[10, 20, 50]}
      onSubmit={({ changedRows }) => console.log(changedRows)} // your API call
    />
  );
}`;

export const productColumnsCode = `"use client";

import type { GridColumnDef } from "@niano/gridly";

export type Product = {
  id: string;
  sku: string;
  name: string;
  stock: number;
  price: number;
};

export const columns: GridColumnDef<Product>[] = [
  {
    id: "sku",
    header: "SKU",
    editable: true,
    filterable: true,
    validate: (value) =>
      /^[A-Z]{3}-\\d{3}$/.test(String(value))
        ? null
        : "Use the form ABC-123",
  },
  { id: "name", header: "Name", editable: true, filterable: true },
  {
    id: "stock",
    header: "Stock",
    editable: true,
    editor: "number",
    validate: (value) =>
      Number.isInteger(value) && Number(value) >= 0
        ? null
        : "Stock must be a whole number from 0",
  },
  { id: "price", header: "Price", editable: true, editor: "number" },
];

export const getRowId = (row: Product) => row.id;`;

export const checkSkusCode = `import type { GridAsyncValidate } from "@niano/gridly";
import type { Product } from "./columns";

export const checkSkus: GridAsyncValidate<Product> = async (
  cells,
  { signal },
) => {
  const response = await fetch("/api/skus/check", {
    method: "POST",
    body: JSON.stringify(cells.map((cell) => cell.value)),
    signal,
  });
  const taken: boolean[] = await response.json();
  return cells.map((_, index) =>
    taken[index] ? "This SKU is already in use" : null,
  );
};`;

export const toolbarCode = `"use client";

import { Grid, type GridColumnDef } from "@niano/gridly";

type Order = { id: string; customer: string; price: number };

const columns: GridColumnDef<Order>[] = [
  { id: "customer", header: "Customer", editable: true, filterable: true },
  { id: "price", header: "Price", editable: true, editor: "number" },
];

export function Orders({ orders }: { orders: Order[] }) {
  return (
    <Grid
      data={orders}
      columns={columns}
      getRowId={(row) => row.id}
      createRow={() => ({ id: crypto.randomUUID(), customer: "", price: 0 })}
      selectableRows
      onSubmit={({ changedRows }) => console.log(changedRows)} // your API call
      // The default buttons, then one of yours.
      toolbar={[
        "default",
        "|",
        { id: "print", label: "Print", onSelect: () => window.print() },
      ]}
      // Your own items in the right-click menu.
      rowMenu={({ rowIds }) => [
        {
          id: "open",
          label: "Open order",
          onSelect: () => console.log(rowIds),
        },
      ]}
    />
  );
}`;

export const pasteExcelCode = `"use client";

import { Grid, type GridColumnDef } from "@niano/gridly";

type Order = { id: string; city: string; date: string; amount: number; code: string };

const columns: GridColumnDef<Order>[] = [
  { id: "city", header: "City", editable: true },
  // 01/02/2027 is the 1st of February.
  { id: "date", header: "Date", editable: true, editor: "date", dateOrder: "dmy" },
  // Reads and shows 1.234.567đ.
  {
    id: "amount",
    header: "Amount",
    editable: true,
    editor: "number",
    format: { style: "currency", currency: "VND" },
  },
  { id: "code", header: "Code", editable: true },
];

export function Orders({ orders }: { orders: Order[] }) {
  return (
    <Grid data={orders} columns={columns} getRowId={(row) => row.id} locale="vi-VN" />
  );
}`;
