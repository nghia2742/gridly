"use client";

import { Grid, type GridColumnDef } from "@gridly/react";

type User = {
  id: string;
  name: string;
  age: number;
};

const users: User[] = [
  { id: "u1", name: "Alpha", age: 30 },
  { id: "u2", name: "Beta", age: 41 },
  { id: "u3", name: "Gamma", age: 25 },
];

const columns: GridColumnDef[] = [
  { id: "name", accessorKey: "name", header: "Name", editable: true },
  { id: "age", accessorKey: "age", header: "Age", editable: true },
];

export default function Home() {
  return (
    <main>
      <h1>Gridly playground</h1>
      <Grid<User> data={users} columns={columns} getRowId={(row) => row.id} />
    </main>
  );
}
