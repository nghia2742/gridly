// The code shown beside each example of validation-examples.tsx; change both together. A test
// checks that every message appears in the code. Apart from the examples, which run in the
// browser, so the server can highlight it.

export const defaultsCode = String.raw`const columns: GridColumnDef<StockRow>[] = [
  // No rule: the text editor accepts any string.
  { id: "item", header: "Item", editable: true },
  // No rule: numbers only, and not an empty cell.
  { id: "qty", header: "Qty", editable: true, editor: "number" },
];`;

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

export const validateExcerpt = `const columns: GridColumnDef<ContactRow>[] = [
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

export const schemaExcerpt = `import { z } from "zod";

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

export const customEditorExcerpt = `const columns: GridColumnDef<EventRow>[] = [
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

export const pasteSample = "Mugs\t2\n\t0\nPlates\tmany";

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

export const serverExcerpt = `// The server answers 422 with, for example,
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
