"use client";

import type { GridAsyncValidate, GridColumnDef, GridSubmission } from "@niano/gridly";
import { z } from "zod";
import { DateEditor } from "@/components/demos/cell-editors";
import { wait } from "@/components/demos/form-demo";
import { LiveCodeBlock } from "@/components/docs/live-code-block";
import { Keys } from "@/components/docs/docs-page";
import { ValidationExample } from "@/components/docs/validation-example";

// Each example keeps its columns and the code shown for them side by side;
// change both together. A test checks that every message appears in the code.

const byId = (row: { id: string }) => row.id;

/* Built-in defaults ------------------------------------------------------ */

type StockRow = { id: string; item: string; qty: number | undefined };

const stockRows: StockRow[] = [
  { id: "s1", item: "Green tea", qty: 120 },
  { id: "s2", item: "Ceramic cup", qty: 35 },
  { id: "s3", item: "Tea pot", qty: 14 },
];

export const defaultsColumns: GridColumnDef<StockRow>[] = [
  { id: "item", header: "Item", editable: true },
  { id: "qty", header: "Qty", editable: true, editor: "number" },
];

export const defaultsCode = String.raw`const columns: GridColumnDef<StockRow>[] = [
  // No rule: the text editor accepts any string.
  { id: "item", header: "Item", editable: true },
  // No rule: numbers only, and not an empty cell.
  { id: "qty", header: "Qty", editable: true, editor: "number" },
];`;

export function DefaultsExample() {
  return (
    <ValidationExample
      label="Built-in defaults example"
      hint={
        <>
          In Qty, type <code>ten</code> and press <Keys>Enter</Keys>. Then clear a Qty cell and
          click elsewhere.
        </>
      }
      initialData={stockRows}
      columns={defaultsColumns}
      getRowId={byId}
      code={defaultsCode}
      codeTitle="columns.tsx"
    />
  );
}

/* Validate function ------------------------------------------------------ */

type ContactRow = { id: string; name: string; email: string; age: number; plan: string };

const contactRows: ContactRow[] = [
  { id: "c1", name: "Maya Chen", email: "maya@example.com", age: 34, plan: "Team" },
  { id: "c2", name: "Jon Bell", email: "jon@example.com", age: 41, plan: "Free" },
  { id: "c3", name: "Priya Shah", email: "priya@example.com", age: 29, plan: "Enterprise" },
];

const plans = ["Free", "Team", "Enterprise"];

export const validateColumns: GridColumnDef<ContactRow>[] = [
  {
    id: "name",
    header: "Name",
    editable: true,
    validate: (value) =>
      typeof value === "string" && value.trim().length >= 2
        ? null
        : "Name must be at least 2 characters",
  },
  {
    id: "email",
    header: "Email",
    editable: true,
    validate: (value) =>
      typeof value === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
        ? null
        : "Enter an email such as ana@example.com",
  },
  {
    id: "age",
    header: "Age",
    editable: true,
    editor: "number",
    validate: (value) =>
      typeof value === "number" && Number.isInteger(value) && value >= 18 && value <= 120
        ? null
        : "Age must be a whole number from 18 to 120",
  },
  {
    id: "plan",
    header: "Plan",
    editable: true,
    validate: (value) =>
      plans.includes(value as string) ? null : "Choose Free, Team or Enterprise",
  },
];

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

const validateExcerpt = `const columns: GridColumnDef<ContactRow>[] = [
${validateEmail}
  // Name, age and plan are in the full sample.
];`;

export const validateCode = String.raw`const plans = ["Free", "Team", "Enterprise"];

const columns: GridColumnDef<ContactRow>[] = [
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
];`;

export function ValidateExample() {
  return (
    <ValidationExample
      label="Validate function example"
      hint={
        <>
          Type <code>maya@</code> in Email or <code>12</code> in Age, then click elsewhere.
        </>
      }
      initialData={contactRows}
      columns={validateColumns}
      getRowId={byId}
      code={validateCode}
      excerpt={validateExcerpt}
      codeTitle="columns.tsx"
    />
  );
}

/* Zod schema ------------------------------------------------------------- */

type ProductRow = {
  id: string;
  sku: string;
  stock: number;
  category: string;
  discount: number | undefined;
};

const productRows: ProductRow[] = [
  { id: "p1", sku: "TEA-001", stock: 120, category: "Tea", discount: 10 },
  { id: "p2", sku: "CUP-010", stock: 35, category: "Cups", discount: undefined },
  { id: "p3", sku: "POT-100", stock: 14, category: "Pots", discount: 5 },
];

export const schemaColumns: GridColumnDef<ProductRow>[] = [
  {
    id: "sku",
    header: "SKU",
    editable: true,
    schema: z.string().regex(/^[A-Z]{3}-\d{3}$/, "Use the form ABC-123"),
  },
  {
    id: "stock",
    header: "Stock",
    editable: true,
    editor: "number",
    schema: z.number().int("Use a whole number").min(0, "Stock cannot be negative"),
  },
  {
    id: "category",
    header: "Category",
    editable: true,
    schema: z.enum(["Tea", "Cups", "Pots"], { error: "Choose Tea, Cups or Pots" }),
  },
  {
    id: "discount",
    header: "Discount %",
    editable: true,
    editor: "number",
    schema: z.number().min(0).max(50, "Discount is at most 50%").optional(),
  },
];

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

const schemaExcerpt = `import { z } from "zod";

const columns: GridColumnDef<ProductRow>[] = [
${schemaNumbers}
  // SKU and category are in the full sample.
];`;

export const schemaCode = String.raw`import { z } from "zod";

const columns: GridColumnDef<ProductRow>[] = [
  {
    id: "sku",
    header: "SKU",
    editable: true,
    schema: z.string().regex(/^[A-Z]{3}-\d{3}$/, "Use the form ABC-123"),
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
];`;

export function SchemaExample() {
  return (
    <ValidationExample
      label="Zod schema example"
      hint={
        <>
          Type <code>2.5</code> in Stock or <code>80</code> in Discount %. An empty discount is
          allowed.
        </>
      }
      initialData={productRows}
      columns={schemaColumns}
      getRowId={byId}
      code={schemaCode}
      excerpt={schemaExcerpt}
      codeTitle="columns.tsx"
    />
  );
}

/* Precedence ------------------------------------------------------------- */

type CodeRow = { id: string; code: string };

const codeRows: CodeRow[] = [
  { id: "k1", code: "ABCD" },
  { id: "k2", code: "WXYZ" },
];

export const precedenceColumns: GridColumnDef<CodeRow>[] = [
  {
    id: "code",
    header: "Code",
    editable: true,
    // Ignored: the column also has validate.
    schema: z.string().length(4, "Schema: exactly 4 characters"),
    validate: (value) =>
      typeof value === "string" && /^[A-Z]+$/.test(value) ? null : "Validate: capital letters only",
  },
];

export const precedenceCode = String.raw`const columns: GridColumnDef<CodeRow>[] = [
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
];`;

export function PrecedenceExample() {
  return (
    <ValidationExample
      label="Precedence example"
      hint={
        <>
          Type <code>ABCDEFG</code>: only the unused schema would reject it. Then try{" "}
          <code>ab12</code>.
        </>
      }
      initialData={codeRows}
      columns={precedenceColumns}
      getRowId={byId}
      code={precedenceCode}
      codeTitle="columns.tsx"
    />
  );
}

/* Custom editor ---------------------------------------------------------- */

type EventRow = { id: string; title: string; date: string };

const eventRows: EventRow[] = [
  { id: "e1", title: "Design review", date: "2026-03-02" },
  { id: "e2", title: "Sprint demo", date: "2026-03-13" },
  { id: "e3", title: "Planning", date: "2026-03-16" },
];

/** Monday to Friday, for a date written as YYYY-MM-DD. */
function isWeekday(value: unknown): boolean {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const day = new Date(value + "T00:00:00Z").getUTCDay();
  return day >= 1 && day <= 5;
}

export const customEditorColumns: GridColumnDef<EventRow>[] = [
  { id: "title", header: "Title", editable: true },
  {
    id: "date",
    header: "Date",
    editable: true,
    validate: (value) => (isWeekday(value) ? null : "Pick a weekday"),
    renderEditor: (editor) => <DateEditor {...editor} label="Date editor" />,
  },
];

const customEditorColumn = String.raw`  {
    id: "date",
    header: "Date",
    editable: true,
    validate: (value) => (isWeekday(value) ? null : "Pick a weekday"),
    // The editor calls commit(value), which runs validate.
    renderEditor: (editor) => (
      <DateEditor {...editor} label="Date editor" />
    ),
  },`;

const customEditorExcerpt = `const columns: GridColumnDef<EventRow>[] = [
  { id: "title", header: "Title", editable: true },
${customEditorColumn}
];`;

export const customEditorCode = String.raw`function isWeekday(value: unknown): boolean {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const day = new Date(value + "T00:00:00Z").getUTCDay();
  return day >= 1 && day <= 5;
}

const columns: GridColumnDef<EventRow>[] = [
  { id: "title", header: "Title", editable: true },
${customEditorColumn}
];

// A rejected value keeps the editor open.
// The demo's editor also commits when it loses focus.
type Props = GridEditorContext & { label: string };

function DateEditor({ value, commit, cancel, label }: Props) {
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

export function CustomEditorExample() {
  return (
    <ValidationExample
      label="Custom editor example"
      hint={
        <>
          Double-click a Date, pick a weekend day and press <Keys>Enter</Keys>. <Keys>Escape</Keys>{" "}
          keeps the old date.
        </>
      }
      initialData={eventRows}
      columns={customEditorColumns}
      getRowId={byId}
      code={customEditorCode}
      excerpt={customEditorExcerpt}
      codeTitle="columns.tsx"
    />
  );
}

/* Paste, cut and fill ---------------------------------------------------- */

type OrderRow = { id: string; product: string; qty: number };

const orderRows: OrderRow[] = [
  { id: "o1", product: "Green tea", qty: 4 },
  { id: "o2", product: "Ceramic cup", qty: 2 },
  { id: "o3", product: "Tea pot", qty: 1 },
  { id: "o4", product: "Tote bag", qty: 3 },
];

export const pasteSample = "Mugs\t2\n\t0\nPlates\tmany";

export const pasteColumns: GridColumnDef<OrderRow>[] = [
  {
    id: "product",
    header: "Product",
    editable: true,
    validate: (value) =>
      typeof value === "string" && value.trim() !== "" ? null : "Product is required",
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
];

export const pasteCode = String.raw`const columns: GridColumnDef<OrderRow>[] = [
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
];`;

/** Accepts every save; the point is the blocked one. */
async function acceptOrders(): Promise<void> {
  await wait(300);
}

export function PasteExample() {
  return (
    <ValidationExample
      label="Paste, cut and fill example"
      hint={
        <>
          Copy the rows below and paste into the first Product cell. Or cut a cell with{" "}
          <Keys>Ctrl/Cmd + X</Keys>. Then press Save.
        </>
      }
      initialData={orderRows}
      columns={pasteColumns}
      getRowId={byId}
      code={pasteCode}
      codeTitle="columns.tsx"
      onSubmit={acceptOrders}
    >
      <LiveCodeBlock title="Rows to paste (tab-separated)" code={pasteSample} />
    </ValidationExample>
  );
}

/* Async checks ----------------------------------------------------------- */

type AccountRow = { id: string; username: string };

const accountRows: AccountRow[] = [
  { id: "a1", username: "maya_chen" },
  { id: "a2", username: "jon" },
  { id: "a3", username: "priya88" },
];

/** Usernames the pretend server already has. */
const takenUsernames = new Set(["admin", "root", "support"]);

export const checkUsernames: GridAsyncValidate<AccountRow> = async (cells, { signal }) => {
  await wait(600, signal);
  return cells.map((cell) =>
    takenUsernames.has(String(cell.value)) ? "This username is taken" : null,
  );
};

export const asyncColumns: GridColumnDef<AccountRow>[] = [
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
];

export const asyncCode = String.raw`const checkUsernames: GridAsyncValidate<AccountRow> = async (
  cells,
  { signal },
) => {
  // One call for every changed cell that passed validate.
  const names = cells.map((cell) => cell.value);
  const taken = await fetchTakenUsernames(names, { signal });
  return cells.map((cell) =>
    taken.has(cell.value) ? "This username is taken" : null,
  );
};

const columns: GridColumnDef<AccountRow>[] = [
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
];`;

export function AsyncExample() {
  return (
    <ValidationExample
      label="Async check example"
      hint={
        <>
          Type <code>admin</code>, <code>root</code> or <code>support</code>. <code>A!</code> fails
          before the server is asked.
        </>
      }
      initialData={accountRows}
      columns={asyncColumns}
      getRowId={byId}
      code={asyncCode}
      codeTitle="columns.tsx"
    />
  );
}

/* Server errors ---------------------------------------------------------- */

type PriceRow = { id: string; product: string; price: number };

const priceRows: PriceRow[] = [
  { id: "r1", product: "Green tea", price: 4.5 },
  { id: "r2", product: "Ceramic cup", price: 12 },
  { id: "r3", product: "Tea pot", price: 32 },
];

export const serverColumns: GridColumnDef<PriceRow>[] = [
  { id: "product", header: "Product" },
  {
    id: "price",
    header: "Price",
    editable: true,
    editor: "number",
    validate: (value) =>
      typeof value === "number" && value > 0 ? null : "Price must be more than 0",
  },
];

/** The pretend server refuses prices over 100. */
export async function savePrices({ changedRows }: GridSubmission<PriceRow>) {
  await wait(500);
  const errors = changedRows
    .filter((row) => row.price > 100)
    .map((row) => ({ rowId: row.id, columnId: "price", message: "The server allows up to 100" }));
  return errors.length > 0 ? { errors } : undefined;
}

const savePricesCode = String.raw`async function savePrices({ changedRows }: GridSubmission<PriceRow>) {
  const response = await fetch("/api/prices", {
    method: "PUT",
    body: JSON.stringify(changedRows),
  });
  if (response.status === 422) {
    // [{ rowId: "r2", columnId: "price", message: "..." }]
    return { errors: await response.json() };
  }
  if (!response.ok) throw new Error("Save failed");
}`;

const useFormCode = `const form = useGridForm({
  initialData,
  columns,
  getRowId,
  onSubmit: savePrices,
});`;

const serverExcerpt = `// The server answers 422 with, for example,
// "The server allows up to 100".
${savePricesCode}

${useFormCode}`;

export const serverCode = `${savePricesCode}

const columns: GridColumnDef<PriceRow>[] = [
  { id: "product", header: "Product" },
  {
    id: "price",
    header: "Price",
    editable: true,
    editor: "number",
    validate: (value) =>
      typeof value === "number" && value > 0
        ? null
        : "Price must be more than 0",
  },
];

// The server rejects with messages such as "The server allows up to 100".
${useFormCode}`;

export function ServerExample() {
  return (
    <ValidationExample
      label="Server errors example"
      hint={
        <>
          Set a Price to <code>150</code> and press Save.
        </>
      }
      initialData={priceRows}
      columns={serverColumns}
      getRowId={byId}
      code={serverCode}
      excerpt={serverExcerpt}
      codeTitle="prices-grid.tsx"
      onSubmit={savePrices}
    />
  );
}
