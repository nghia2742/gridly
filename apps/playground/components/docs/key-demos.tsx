"use client";

import { useState } from "react";
import { Grid, type GridColumnDef } from "@niano/gridly";
import { members, startAt, type Member } from "@/components/docs/demo-members";
import { KeyArea } from "@/components/docs/key-practice";

const getRowId = (row: { id: string }) => row.id;
const save = () => {};

/* Move and select: more rows and columns than fit, so the jumps have somewhere to go. */

type Person = Member & { city: string; role: string; email: string };

const cities = ["Hanoi", "Oslo", "Lima", "Porto", "Kyoto"];
const roles = ["Designer", "Engineer", "Analyst", "Manager"];
const people: Person[] = Array.from({ length: 40 }, (_, index) => {
  const member = members[index % members.length]!;
  return {
    ...member,
    id: `p${index + 1}`,
    city: cities[index % cities.length]!,
    role: roles[index % roles.length]!,
    email: `${member.name.split(" ")[0]!.toLowerCase()}${index + 1}@example.com`,
  };
});

const peopleColumns: GridColumnDef<Person>[] = [
  { id: "name", header: "Name", width: 160 },
  { id: "team", header: "Team", width: 160 },
  { id: "city", header: "City", width: 160 },
  { id: "role", header: "Role", width: 160 },
  { id: "email", header: "Email", width: 220 },
  { id: "score", header: "Score", width: 120 },
];

export function MoveKeysDemo() {
  const start = startAt("p2", "team");
  return (
    <KeyArea groups={["move"]}>
      <Grid
        data={people}
        columns={peopleColumns}
        getRowId={getRowId}
        selectableRows
        aria-label="People to move around in"
        className="demo-grid"
        height={260}
        defaultActiveCell={start.cell}
        defaultCellSelection={start.selection}
      />
    </KeyArea>
  );
}

/* Edit: one column of each kind that has keys of its own. */

type Task = {
  id: string;
  title: string;
  notes: string;
  tags: string[];
  done: boolean;
  link: string;
};

const tags = ["Design", "Docs", "Bug", "Release"];

const tasks: Task[] = [
  {
    id: "T-1",
    title: "Draft the brief",
    notes: "Two pages.",
    tags: ["Docs"],
    done: true,
    link: "https://example.com",
  },
  {
    id: "T-2",
    title: "Review colors",
    notes: "Ask Maya.",
    tags: ["Design"],
    done: false,
    link: "https://example.com",
  },
  { id: "T-3", title: "Ship the beta", notes: "", tags: ["Release"], done: false, link: "https://example.com" },
];

const taskColumns: GridColumnDef<Task>[] = [
  { id: "id", header: "ID", width: 90 },
  { id: "title", header: "Task", width: 130, editable: true },
  { id: "notes", header: "Notes", width: 105, editable: true, editor: "longtext" },
  { id: "tags", header: "Tags", width: 115, editable: true, editor: "multiselect", options: tags },
  { id: "done", header: "Done", width: 110, editable: true, editor: "checkbox" },
  { id: "link", header: "Link", width: 170, editable: true, editor: "link" },
];

let added = 0;
const createTask = (): Task => ({
  id: `T-new${++added}`,
  title: "",
  notes: "",
  tags: [],
  done: false,
  link: "",
});

export function EditKeysDemo() {
  const start = startAt("T-1", "title");
  return (
    <KeyArea groups={["move", "edit", "editor", "list", "clipboard"]}>
      <Grid
        data={tasks}
        columns={taskColumns}
        getRowId={getRowId}
        onSubmit={save}
        createRow={createTask}
        actions={false}
        aria-label="Tasks to edit"
        className="demo-grid"
        height={200}
        defaultActiveCell={start.cell}
        defaultCellSelection={start.selection}
      />
    </KeyArea>
  );
}

/* Clipboard and history, find, headers: the members table. */

const memberColumns: GridColumnDef<Member>[] = [
  { id: "name", header: "Name", width: 170, editable: true, filterable: true },
  { id: "team", header: "Team", width: 170, editable: true, filterable: true },
  { id: "score", header: "Score", width: 120, editable: true, editor: "number", filterable: true },
];

export function ClipboardKeysDemo() {
  const start = startAt("m1", "name");
  const [rows] = useState(() => members.slice(0, 4));
  return (
    <KeyArea groups={["move", "clipboard"]}>
      <Grid
        data={rows}
        columns={memberColumns}
        getRowId={getRowId}
        onSubmit={save}
        actions={false}
        aria-label="Members to copy and paste"
        className="demo-grid"
        height={200}
        // Two cells selected: Ctrl + C has something to take.
        defaultActiveCell={start.cell}
        defaultCellSelection={[{ ...start.selection[0]!, focusColumnId: "team" }]}
      />
    </KeyArea>
  );
}

export function FindKeysDemo() {
  const start = startAt("m1", "name");
  return (
    <KeyArea groups={["move", "find"]}>
      <Grid
        data={members}
        columns={memberColumns}
        getRowId={getRowId}
        onSubmit={save}
        actions={false}
        aria-label="Members to search"
        className="demo-grid"
        height={260}
        defaultActiveCell={start.cell}
        defaultCellSelection={start.selection}
      />
    </KeyArea>
  );
}

export function HeaderKeysDemo() {
  return (
    <KeyArea groups={["move", "header"]}>
      <Grid
        data={members}
        columns={memberColumns}
        getRowId={getRowId}
        onSubmit={save}
        actions={false}
        aria-label="Members to sort and filter"
        className="demo-grid"
        height={260}
      />
    </KeyArea>
  );
}
