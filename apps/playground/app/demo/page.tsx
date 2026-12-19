"use client";

import { Grid, type GridColumnDef } from "@gridly/react";

type DemoUser = {
  id: string;
  name: string;
  email: string;
  age: number;
};

const columns: GridColumnDef[] = [
  { id: "name", accessorKey: "name", header: "Name" },
  { id: "email", accessorKey: "email", header: "Email" },
  { id: "age", accessorKey: "age", header: "Age" },
];

const rows: DemoUser[] = Array.from({ length: 10000 }, (_, index) => ({
  id: `demo-${index}`,
  name: `User ${index}`,
  email: `user${index}@example.com`,
  age: 20 + (index % 50),
}));

export default function DemoPage() {
  return (
    <main>
      <h1>10,000-row virtualized dataset</h1>
      <p>Only visible rows plus overscan are in the DOM.</p>
      <Grid<DemoUser>
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        className="demo-grid"
      />
    </main>
  );
}
