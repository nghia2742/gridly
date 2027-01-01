import { importCsv, type GridColumnDef } from "@niano/gridly";
import { SelectEditor } from "@/components/demos/cell-editors";
import { LineIcon } from "@/components/line-icon";
import { rowStatuses, StatusBadge, type RowStatus } from "@/components/demos/status-badge";

export type Person = {
  id: string;
  name: string;
  email: string;
  role: string;
  team: string;
  location: string;
  status: RowStatus;
  score: number;
  salary: number;
  startDate: string;
  remote: boolean;
  phone: string;
  notes: string;
};

const ROW_COUNT = 10_000;

const firstNames = ["Maya", "Jon", "Priya", "Luca", "Noor", "Sam", "Elena", "Theo", "Aiko", "Omar"];
const lastNames = ["Chen", "Bell", "Shah", "Rossi", "Haddad", "Okafor", "Voss", "Martin", "Sato"];
const roles = ["Designer", "Engineer", "Analyst", "Manager", "Support", "Writer", "Researcher"];
const teams = ["Design systems", "Platform", "Data", "Product"];
const locations = ["Hanoi", "Berlin", "Lagos", "Lisbon", "Osaka"];
const notes = ["", "On leave until Monday", "", "Mentors two new hires", "Prefers async", ""];

function pick<T>(items: readonly T[], index: number): T {
  return items[index % items.length] as T;
}

// Built once: a million rows would otherwise format the same texts again and again.
const names = firstNames.flatMap((first) => lastNames.map((last) => `${first} ${last}`));
const addresses = names.map((name) => name.replace(" ", ".").toLowerCase());
const twoDigits = Array.from({ length: 100 }, (_, value) => String(value).padStart(2, "0"));

function personAt(index: number): Person {
  const name = (index % firstNames.length) * lastNames.length + (index % lastNames.length);
  return {
    id: `p${index + 1}`,
    name: names[name]!,
    email: `${addresses[name]}${index + 1}@example.com`,
    role: pick(roles, index),
    team: pick(teams, index),
    location: pick(locations, index),
    status: pick(rowStatuses, index),
    score: 40 + ((index * 37) % 61),
    salary: 42_000 + ((index * 1_700) % 78_000),
    startDate: `${2016 + (index % 10)}-${twoDigits[1 + ((index * 5) % 12)]}-${twoDigits[1 + ((index * 11) % 28)]}`,
    remote: index % 2 === 0,
    phone: `555-01${twoDigits[index % 100]}`,
    notes: pick(notes, index),
  };
}

export function createPeople(count = ROW_COUNT): Person[] {
  return Array.from({ length: count }, (_, index) => personAt(index));
}

/** Rows made before the page gets to answer again. */
const CHUNK = 20_000;

/**
 * `createPeople` in pieces, so that a large table does not freeze the page. Stops, and returns
 * null, when `wanted` says no.
 */
export async function createPeopleInChunks(
  count: number,
  wanted: () => boolean = () => true,
): Promise<Person[] | null> {
  const rows: Person[] = [];
  while (rows.length < count) {
    await new Promise((resolve) => setTimeout(resolve, 0));
    if (!wanted()) return null;
    const end = Math.min(count, rows.length + CHUNK);
    for (let index = rows.length; index < end; index += 1) rows.push(personAt(index));
  }
  return rows;
}

let added = 0;

/** A new row: only the name and the email are left to fill in. */
export function createPerson(columnCount: number): Person {
  added += 1;
  const person: Person = {
    id: `new${added}`,
    name: "",
    email: "",
    role: "",
    team: teams[0]!,
    location: locations[0]!,
    status: "pending",
    score: 0,
    salary: 42_000,
    startDate: "2026-01-05",
    remote: false,
    phone: "",
    notes: "",
  };
  const values = person as unknown as Record<string, number>;
  for (let column = 13; column <= columnCount; column++) values[`c${column}`] = 0;
  return person;
}

const oneOf = (options: readonly string[]) => (value: unknown) =>
  options.includes(value as string) ? null : `Choose ${options.join(", ")}`;

const between = (name: string, min: number, max: number) => (value: unknown) =>
  typeof value === "number" && value >= min && value <= max
    ? null
    : `${name} must be a number from ${min} to ${max}`;

function isDate(value: unknown): boolean {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  // Dates such as 2024-02-31 roll over to another day.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

const numberCell = (text: string) => (
  <span className="block truncate text-right tabular-nums">{text}</span>
);

const shared = { editable: true, filterable: true };

export const peopleColumns: GridColumnDef<Person>[] = [
  {
    ...shared,
    id: "name",
    header: "Name",
    icon: <LineIcon name="person" />,
    width: 175,
    validate: (value) =>
      typeof value === "string" && value.trim().length >= 2
        ? null
        : "Name must be at least 2 characters",
  },
  {
    ...shared,
    id: "email",
    header: "Email",
    icon: <LineIcon name="mail" />,
    width: 235,
    editor: "email",
    validate: (value) =>
      typeof value === "string" && /^\S+@\S+\.\S+$/.test(value) ? null : "Enter an email address",
  },
  { ...shared, id: "role", header: "Role", icon: <LineIcon name="role" />, width: 140 },
  {
    ...shared,
    id: "team",
    header: "Team",
    icon: <LineIcon name="team" />,
    width: 160,
    validate: oneOf(teams),
    editor: "select",
    options: teams,
  },
  {
    ...shared,
    id: "location",
    header: "Location",
    icon: <LineIcon name="place" />,
    width: 155,
    validate: oneOf(locations),
    editor: "select",
    searchable: true,
    options: locations,
  },
  {
    ...shared,
    id: "status",
    header: "Status",
    icon: <LineIcon name="status" />,
    width: 165,
    validate: oneOf(rowStatuses),
    // A custom cell and editor, built with this site's own components.
    cell: ({ value }) => <StatusBadge status={value as RowStatus} />,
    renderEditor: (editor) => (
      <SelectEditor {...editor} label="Status editor" options={rowStatuses} />
    ),
  },
  {
    ...shared,
    id: "score",
    header: "Score",
    icon: <LineIcon name="score" />,
    width: 140,
    editor: "number",
    summary: "average",
    validate: between("Score", 0, 100),
    cell: ({ value }) => numberCell(String(value ?? "")),
  },
  {
    ...shared,
    id: "salary",
    header: "Salary",
    icon: <LineIcon name="money" />,
    width: 145,
    editor: "number",
    format: { style: "currency", currency: "USD", decimals: 0 },
    summary: "average",
    validate: between("Salary", 0, 1_000_000),
  },
  {
    ...shared,
    id: "startDate",
    header: "Start date",
    icon: <LineIcon name="date" />,
    width: 165,
    editor: "date",
    validate: (value) => (isDate(value) ? null : "Enter a date as YYYY-MM-DD"),
  },
  {
    ...shared,
    id: "remote",
    header: "Remote",
    icon: <LineIcon name="home" />,
    width: 140,
    editor: "checkbox",
    validate: (value) => (typeof value === "boolean" ? null : "Remote must be true or false"),
  },
  { ...shared, id: "phone", header: "Phone", icon: <LineIcon name="phone" />, width: 140 },
  {
    ...shared,
    id: "notes",
    header: "Notes",
    icon: <LineIcon name="notes" />,
    width: 220,
    editor: "longtext",
  },
];

/**
 * The people columns and, above 12, number columns named "Column 13" and on. Rows get
 * their values from `addExtraValues`.
 */
export function columnsFor(count: number): GridColumnDef<Person>[] {
  const extra = Array.from({ length: Math.max(0, count - peopleColumns.length) }, (_, index) => {
    const column = peopleColumns.length + 1 + index;
    const header = `Column ${column}`;
    return {
      ...shared,
      id: `c${column}`,
      header,
      width: 110,
      editor: "number" as const,
      validate: (value: unknown) => (Number.isFinite(value) ? null : `${header} must be a number`),
    };
  });
  return [...peopleColumns, ...extra];
}

/**
 * Writes the values of columns 13 to `count` into rows that lack them: row * 1000 + column.
 * In place, so a form's draft keeps its edits when columns are added, and only once.
 */
export function addExtraValues(rows: Person[], count: number): Person[] {
  const first = peopleColumns.length + 1;
  if (count >= first) {
    rows.forEach((row, index) => {
      const values = row as unknown as Record<string, number>;
      if (values[`c${count}`] !== undefined) return;
      for (let column = first; column <= count; column++) {
        values[`c${column}`] ??= index * 1000 + column;
      }
    });
  }
  return rows;
}

/** How many columns a CSV file asks for: up to the last "Column N" its header names. */
export function csvColumnCount(text: string): number {
  const header = text.slice(0, text.indexOf("\n") >>> 0);
  const numbers = Array.from(header.matchAll(/(?:^|,)\s*Column (\d+)\s*(?=,|$)/g), (match) =>
    Number(match[1]),
  );
  return Math.max(peopleColumns.length, ...numbers.filter((number) => number <= 1000));
}

/** Turns CSV text into rows; any problem rejects the whole file. */
export function parsePeople(text: string): { rows: Person[]; errors: string[] } {
  const columns = columnsFor(csvColumnCount(text));
  const result = importCsv(text, columns, { hasHeaderRow: true });
  if (!result.ok || result.rows === null) {
    return { rows: [], errors: result.errors.map((error) => error.message) };
  }
  // The playground wants whole people: no column left out, none it does not know.
  const wrong = [
    ...result.missing.map(
      (id) => `Missing column: ${String(columns.find((column) => column.id === id)?.header ?? id)}`,
    ),
    ...result.unmatched.map((name) => `Unknown column: ${name}`),
  ];
  if (wrong.length > 0) return { rows: [], errors: wrong };
  const errors: string[] = [];
  const rows = result.rows.map((record, index) => {
    const row: Record<string, unknown> = { ...record, id: `csv${index + 1}` };
    for (const column of columns) {
      if (column.editor === "number") {
        // importCsv converts number columns; text it could not convert stays
        // text, and Number("") would be 0.
        const value = String(record[column.id] ?? "").trim();
        row[column.id] = value ? Number(value) : Number.NaN;
      }
      const error = column.validate?.(row[column.id]);
      // The header is CSV row 1.
      if (error) errors.push(`Row ${index + 2}: ${error}`);
    }
    return row as Person;
  });
  return { rows, errors };
}
