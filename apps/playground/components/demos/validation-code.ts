// The Code tab of each example in validation-examples.tsx; change both together. A test checks
// that every message appears in the code. Apart from the examples, which run in the browser, so
// the server can highlight it.

/** A whole file around the columns of one example. */
function sample(
  columns: string,
  row: string,
  { values = "", types = "", jsx = "" }: { values?: string; types?: string; jsx?: string } = {},
) {
  return `"use client";

${values}import { Grid, ${types}type GridColumnDef } from "@niano/gridly";

type Row = ${row};

${columns}

export function Example({ rows }: { rows: Row[] }) {
  return <Grid data={rows} columns={columns} getRowId={(row) => row.id}${jsx} />;
}`;
}

const zod = 'import { z } from "zod";\n';

export const defaultsCode = sample(
  String.raw`const columns: GridColumnDef<Row>[] = [
  // No rule: the text editor accepts any string.
  { id: "item", header: "Item", editable: true },
  // No rule: numbers only, and not an empty cell.
  { id: "qty", header: "Qty", editable: true, editor: "number" },
];`,
  "{ id: string; item: string; qty?: number }",
);

const validateEmail = String.raw`  {
    id: "email",
    header: "Email",
    editable: true,
    // Return a message to reject the value, or null to accept it.
    validate: (value) =>
      typeof value === "string" &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
        ? null
        : "Enter an email such as ana@example.com",
  },`;

export const validateExcerpt = sample(
  `const columns: GridColumnDef<Row>[] = [
${validateEmail}
  // Name, age and plan are in all-columns.tsx.
];`,
  "{ id: string; email: string }",
);

export const validateCode = sample(
  `const plans = ["Free", "Team", "Enterprise"];

const columns: GridColumnDef<Row>[] = [
  {
    id: "name",
    header: "Name",
    editable: true,
    validate: (value) =>
      typeof value === "string" && value.trim().length >= 2
        ? null
        : "Name must be at least 2 characters",
  },
${validateEmail}
  {
    id: "age",
    header: "Age",
    editable: true,
    editor: "number",
    // validate replaces the default check, so test the type too.
    validate: (value) =>
      typeof value === "number" &&
      Number.isInteger(value) &&
      value >= 18 &&
      value <= 120
        ? null
        : "Age must be a whole number from 18 to 120",
  },
  {
    id: "plan",
    header: "Plan",
    editable: true,
    validate: (value) =>
      plans.includes(value as string)
        ? null
        : "Choose Free, Team or Enterprise",
  },
];`,
  "{ id: string; name: string; email: string; age: number; plan: string }",
);

const schemaNumbers = String.raw`  {
    id: "stock",
    header: "Stock",
    editable: true,
    editor: "number",
    // The first failing check gives the message.
    schema: z
      .number()
      .int("Use a whole number")
      .min(0, "Stock cannot be negative"),
  },
  {
    id: "discount",
    header: "Discount %",
    editable: true,
    editor: "number",
    // An empty number cell is undefined; .optional() accepts it.
    schema: z
      .number()
      .min(0)
      .max(50, "Discount is at most 50%")
      .optional(),
  },`;

export const schemaExcerpt = sample(
  `const columns: GridColumnDef<Row>[] = [
${schemaNumbers}
  // SKU and category are in all-columns.tsx.
];`,
  "{ id: string; stock: number; discount?: number }",
  { values: zod },
);

export const schemaCode = sample(
  `const columns: GridColumnDef<Row>[] = [
  {
    id: "sku",
    header: "SKU",
    editable: true,
    schema: z.string().regex(/^[A-Z]{3}-\\d{3}$/, "Use the form ABC-123"),
  },
  {
    id: "category",
    header: "Category",
    editable: true,
    schema: z.enum(["Tea", "Cups", "Pots"], {
      error: "Choose Tea, Cups or Pots",
    }),
  },
${schemaNumbers}
];`,
  "{ id: string; sku: string; stock: number; category: string; discount?: number }",
  { values: zod },
);

export const precedenceCode = sample(
  String.raw`const columns: GridColumnDef<Row>[] = [
  {
    id: "code",
    header: "Code",
    editable: true,
    // Ignored: the column also has validate.
    schema: z.string().length(4, "Schema: exactly 4 characters"),
    validate: (value) =>
      typeof value === "string" && /^[A-Z]+$/.test(value)
        ? null
        : "Validate: capital letters only",
  },
];`,
  "{ id: string; code: string }",
  { values: zod },
);

export const customEditorCode = sample(
  String.raw`function isWeekday(value: unknown): boolean {
  const day = new Date(value + "T00:00:00Z").getUTCDay();
  return day >= 1 && day <= 5;
}

const columns: GridColumnDef<Row>[] = [
  { id: "title", header: "Title", editable: true },
  {
    id: "date",
    header: "Date",
    editable: true,
    validate: (value) => (isWeekday(value) ? null : "Pick a weekday"),
    // The editor calls commit(value), which runs validate.
    renderEditor: (editor) => (
      <DateEditor {...editor} label="Date editor" />
    ),
  },
];`,
  "{ id: string; title: string; date: string }",
  { values: 'import { DateEditor } from "./date-editor";\n' },
);

export const dateEditorCode = String.raw`"use client";

import type { GridEditorContext } from "@niano/gridly";

// A rejected value keeps the editor open.
// The demo's editor also commits when it loses focus.
type Props = GridEditorContext & { label: string };

export function DateEditor({ value, commit, cancel, label }: Props) {
  return (
    <input
      type="date"
      aria-label={label}
      autoFocus
      defaultValue={String(value ?? "")}
      onKeyDown={(event) => {
        if (event.key === "Enter") commit(event.currentTarget.value);
        if (event.key === "Escape") cancel();
      }}
    />
  );
}`;

export const pasteSample = "Mugs\t2\n\t0\nPlates\tmany";

export const pasteCode = sample(
  String.raw`const columns: GridColumnDef<Row>[] = [
  {
    id: "product",
    header: "Product",
    editable: true,
    validate: (value) =>
      typeof value === "string" && value.trim() !== ""
        ? null
        : "Product is required",
  },
  {
    id: "qty",
    header: "Qty",
    editable: true,
    editor: "number",
    validate: (value) =>
      typeof value === "number" && Number.isInteger(value) && value >= 1
        ? null
        : "Qty must be a whole number from 1",
  },
];`,
  "{ id: string; product: string; qty: number }",
);

export const asyncCode = sample(
  String.raw`const checkUsernames: GridAsyncValidate<Row> = async (
  cells,
  { signal },
) => {
  // One call for every changed cell that passed validate.
  const names = cells.map((cell) => cell.value);
  const response = await fetch("/api/usernames/taken", {
    method: "POST",
    body: JSON.stringify(names),
    signal,
  });
  const taken: unknown[] = await response.json();
  return cells.map((cell) =>
    taken.includes(cell.value) ? "This username is taken" : null,
  );
};

const columns: GridColumnDef<Row>[] = [
  {
    id: "username",
    header: "Username",
    editable: true,
    validate: (value) =>
      typeof value === "string" && /^[a-z0-9_]{3,15}$/.test(value)
        ? null
        : "Use 3 to 15 lowercase letters, digits or _",
    validateAsync: checkUsernames,
  },
];`,
  "{ id: string; username: string }",
  { types: "type GridAsyncValidate, " },
);

export const serverCode = sample(
  String.raw`async function savePrices({ changedRows }: GridSubmission<Row>) {
  const response = await fetch("/api/prices", {
    method: "PUT",
    body: JSON.stringify(changedRows),
  });
  // [{ rowId: "r2", columnId: "price", message: "The server allows up to 100" }]
  if (response.status === 422) return { errors: await response.json() };
  if (!response.ok) throw new Error("Save failed");
}

const columns: GridColumnDef<Row>[] = [
  { id: "product", header: "Product" },
  {
    id: "price",
    header: "Price",
    editable: true,
    editor: "number",
    validate: (value) => (Number(value) > 0 ? null : "Price must be more than 0"),
  },
];`,
  "{ id: string; product: string; price: number }",
  { types: "type GridSubmission, ", jsx: " onSubmit={savePrices}" },
);

export const requiredCode = sample(
  String.raw`const columns: GridColumnDef<Row>[] = [
  // An empty cell is an error, and the header shows *.
  { id: "name", header: "Name", editable: true, required: true },
  // This rule refuses an empty cell, so the * comes by itself.
  { id: "team", header: "Team", editable: true,
    validate: (value) => (value === "" ? "Pick a team" : null) },
  // An empty cell is fine, also for a number.
  { id: "age", header: "Age", editable: true, editor: "number",
    required: false },
];`,
  "{ id: string; name: string; team: string; age?: number }",
);

export const uniqueCode = sample(
  String.raw`const columns: GridColumnDef<Row>[] = [
  { id: "order", header: "Order" },
  { id: "sku", header: "SKU", editable: true },
  // No line ID twice under one order and SKU.
  { id: "line", header: "Line", editable: true,
    unique: { within: ["order", "sku"] } },
];`,
  "{ id: string; order: string; sku: string; line: string }",
);

export const validateRowsCode = `"use client";

import { Grid, type GridColumnDef, type GridValidateRows } from "@niano/gridly";

type Row = { id: string; channel: string; share: number };

const columns: GridColumnDef<Row>[] = [
  { id: "channel", header: "Channel" },
  { id: "share", header: "Share %", editable: true, editor: "number" },
];

// All shares together, at most 100.
const checkShares: GridValidateRows<Row> = (rows) => {
  const total = rows.reduce(
    (sum, row) => sum + (Number.isFinite(row.share) ? row.share : 0),
    0,
  );
  if (total <= 100) return [];
  return rows.map((row) => ({
    rowId: row.id,
    columnId: "share",
    message: "The shares add up to more than 100%",
  }));
};

export function Example({ rows }: { rows: Row[] }) {
  return (
    <Grid
      data={rows}
      columns={columns}
      getRowId={(row) => row.id}
      validateRows={checkShares}
    />
  );
}`;
