"use client";

import { useState } from "react";
import { Grid, useGridForm, type CellAddress, type GridColumnDef } from "@niano/gridly";

type Player = {
  id: string;
  name: string;
  score: number;
  team: string;
  active: boolean;
  due: string;
  starts: string;
  price: number;
  share: number;
  skills: string[];
  city: string;
  notes: string;
  site: string;
  email: string;
  time: string;
  phone: string;
  spent: number;
  stars: number;
  owner: string;
  files: Array<{ name: string; url: string }>;
};

const people = [
  { id: "u1", name: "Maya Chen" },
  { id: "u2", name: "Luis Ortiz" },
];

const players: Player[] = [
  {
    id: "p1",
    time: "09:30",
    phone: "4155550132",
    spent: 5400,
    stars: 4,
    owner: "u1",
    files: [{ name: "brief.pdf", url: "https://example.com/brief.pdf" }],
    name: "Maya Chen",
    score: 42000,
    team: "design",
    active: true,
    due: "2026-02-01",
    starts: "2026-02-01T09:30",
    price: 1200.5,
    share: 0.45,
    skills: ["react", "css"],
    city: "hanoi",
    notes: "Call back on Monday.\nAsk for the invoice.",
    site: "example.com",
    email: "maya@example.com",
  },
  {
    id: "p2",
    time: "14:00",
    phone: "2125550198",
    spent: 2700,
    stars: 2,
    owner: "u2",
    files: [],
    name: "Luis Ortiz",
    score: 38500,
    team: "sales",
    active: false,
    due: "2026-03-14",
    starts: "2026-03-14T14:00",
    price: 80,
    share: 0.1,
    skills: [],
    city: "madrid",
    notes: "",
    site: "example.org",
    email: "luis@example.com",
  },
  {
    id: "p3",
    time: "",
    phone: "",
    spent: 28800,
    stars: 5,
    owner: "u1",
    files: [],
    name: "Aiko Tanaka",
    score: 51200,
    team: "design",
    active: true,
    due: "",
    starts: "",
    price: 640,
    share: 0.25,
    skills: ["node"],
    city: "danang",
    notes: "New",
    site: "",
    email: "aiko@example.com",
  },
];

const columns: GridColumnDef<Player>[] = [
  { id: "name", header: "Name", width: 180, editable: true },
  { id: "score", header: "Score", width: 130, editable: true, editor: "number" },
  {
    id: "team",
    header: "Team",
    width: 150,
    editable: true,
    editor: "select",
    options: [
      { value: "design", label: "Design" },
      { value: "sales", label: "Sales" },
    ],
  },
  { id: "active", header: "Active", width: 100, editable: true, editor: "checkbox" },
  { id: "due", header: "Date", width: 140, editable: true, editor: "date" },
  { id: "starts", header: "Date and time", width: 200, editable: true, editor: "datetime" },
  {
    id: "price",
    header: "Currency",
    width: 130,
    editable: true,
    editor: "number",
    format: { style: "currency", currency: "USD" },
  },
  {
    id: "share",
    header: "Percent",
    width: 110,
    editable: true,
    editor: "number",
    format: { style: "percent" },
  },
  {
    id: "skills",
    header: "Multi-select",
    width: 170,
    editable: true,
    editor: "multiselect",
    options: [
      { value: "react", label: "React" },
      { value: "css", label: "CSS" },
      { value: "node", label: "Node.js" },
    ],
  },
  {
    id: "city",
    header: "Searchable select",
    width: 170,
    editable: true,
    editor: "select",
    searchable: true,
    options: [
      { value: "danang", label: "Đà Nẵng" },
      { value: "hanoi", label: "Hà Nội" },
      { value: "lisbon", label: "Lisbon" },
      { value: "madrid", label: "Madrid" },
      { value: "osaka", label: "Osaka" },
    ],
  },
  { id: "notes", header: "Long text", width: 200, editable: true, editor: "longtext" },
  { id: "site", header: "Link", width: 160, editable: true, editor: "link" },
  { id: "email", header: "Email", width: 200, editable: true, editor: "email" },
  { id: "time", header: "Time", width: 130, editable: true, editor: "time" },
  { id: "phone", header: "Phone", width: 170, editable: true, editor: { type: "phone", country: "US" } },
  { id: "spent", header: "Duration", width: 130, editable: true, editor: "duration" },
  { id: "stars", header: "Rating", width: 150, editable: true, editor: "rating" },
  { id: "owner", header: "Person", width: 170, editable: true, editor: { type: "person", people } },
  { id: "files", header: "File", width: 180, editable: true, editor: "file" },
];

const getRowId = (row: Player) => row.id;

/** One column for each cell type, and what the active cell stores. */
export function CellTypesDemo() {
  const form = useGridForm({ initialData: players, columns, getRowId });
  const [activeCell, setActiveCell] = useState<CellAddress | null>(null);
  const row = form.data.find((entry) => entry.id === activeCell?.rowId);
  const column = columns.find((entry) => entry.id === activeCell?.columnId);
  const value: unknown = row?.[column?.id as keyof Player];

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div data-ui className="site-ui-fragment min-w-0 p-2 bg-background">
        <Grid<Player>
          {...form.gridProps}
          toolbar
          activeCell={activeCell}
          onActiveCellChange={setActiveCell}
          aria-label="One column for each cell type"
          className="demo-grid"
          height={220}
        />
      </div>
      <p role="status" className="rounded-lg bg-secondary px-3 py-2 text-sm">
        {row && column ? (
          <>
            {String(column.header)} stores{" "}
            <code>{value === undefined ? "undefined" : JSON.stringify(value)}</code>,{" "}
            {Array.isArray(value) ? "an " : "a "}
            <code>{Array.isArray(value) ? "array" : typeof value}</code>.
          </>
        ) : (
          "Select a cell to see what it stores."
        )}
      </p>
    </div>
  );
}
