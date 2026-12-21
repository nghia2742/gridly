import { importCsv, type GridColumnDef } from "@niano/gridly";
import { CheckboxEditor, DateEditor, SelectEditor } from "@/components/demos/cell-editors";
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
  remote: string;
  phone: string;
  notes: string;
};

const ROW_COUNT = 10_000;

const firstNames = ["Maya", "Jon", "Priya", "Luca", "Noor", "Sam", "Elena", "Theo", "Aiko", "Omar"];
const lastNames = ["Chen", "Bell", "Shah", "Rossi", "Haddad", "Okafor", "Voss", "Martin", "Sato"];
const roles = ["Designer", "Engineer", "Analyst", "Manager", "Support", "Writer", "Researcher"];
const teams = ["Design systems", "Platform", "Data", "Product"];
const locations = ["Hanoi", "Berlin", "Lagos", "Lisbon", "Osaka"];
const answers = ["Yes", "No"];
const notes = ["", "On leave until Monday", "", "Mentors two new hires", "Prefers async", ""];

function pick<T>(items: readonly T[], index: number): T {
  return items[index % items.length] as T;
}

export function createPeople(count = ROW_COUNT): Person[] {
  return Array.from({ length: count }, (_, index) => {
    const first = pick(firstNames, index);
    const last = pick(lastNames, index);
    const month = String(1 + ((index * 5) % 12)).padStart(2, "0");
    const day = String(1 + ((index * 11) % 28)).padStart(2, "0");
    return {
      id: `p${index + 1}`,
      name: `${first} ${last}`,
      email: `${first}.${last}${index + 1}@example.com`.toLowerCase(),
      role: pick(roles, index),
      team: pick(teams, index),
      location: pick(locations, index),
      status: pick(rowStatuses, index),
      score: 40 + ((index * 37) % 61),
      salary: 42_000 + ((index * 1_700) % 78_000),
      startDate: `${2016 + (index % 10)}-${month}-${day}`,
      remote: pick(answers, index),
      phone: `555-01${String(index % 100).padStart(2, "0")}`,
      notes: pick(notes, index),
    };
  });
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
    renderEditor: (editor) => <SelectEditor {...editor} label="Team editor" options={teams} />,
  },
  {
    ...shared,
    id: "location",
    header: "Location",
    icon: <LineIcon name="place" />,
    width: 155,
    validate: oneOf(locations),
    renderEditor: (editor) => (
      <SelectEditor {...editor} label="Location editor" options={locations} />
    ),
  },
  {
    ...shared,
    id: "status",
    header: "Status",
    icon: <LineIcon name="status" />,
    width: 165,
    validate: oneOf(rowStatuses),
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
    validate: between("Score", 0, 100),
    cell: ({ value }) => numberCell(String(value)),
  },
  {
    ...shared,
    id: "salary",
    header: "Salary",
    icon: <LineIcon name="money" />,
    width: 145,
    editor: "number",
    validate: between("Salary", 0, 1_000_000),
    cell: ({ value }) => numberCell(`$${Number(value).toLocaleString("en-US")}`),
  },
  {
    ...shared,
    id: "startDate",
    header: "Start date",
    icon: <LineIcon name="date" />,
    width: 165,
    validate: (value) => (isDate(value) ? null : "Enter a date as YYYY-MM-DD"),
    renderEditor: (editor) => <DateEditor {...editor} label="Start date editor" />,
  },
  {
    ...shared,
    id: "remote",
    header: "Remote",
    icon: <LineIcon name="home" />,
    width: 140,
    validate: oneOf(answers),
    renderEditor: (editor) => <CheckboxEditor {...editor} label="Remote editor" />,
  },
  { ...shared, id: "phone", header: "Phone", icon: <LineIcon name="phone" />, width: 140 },
  { ...shared, id: "notes", header: "Notes", icon: <LineIcon name="notes" />, width: 220 },
];

/** Turns CSV text into rows; any problem rejects the whole file. */
export function parsePeople(text: string): { rows: Person[]; errors: string[] } {
  const result = importCsv(text, peopleColumns, { hasHeaderRow: true });
  if (!result.ok || result.rows === null) {
    return { rows: [], errors: result.errors.map((error) => error.message) };
  }
  const errors: string[] = [];
  const rows = result.rows.map((record, index) => {
    const row: Record<string, unknown> = { ...record, id: `csv${index + 1}` };
    for (const column of peopleColumns) {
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
