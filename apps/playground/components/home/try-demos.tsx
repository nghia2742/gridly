"use client";

import { useState } from "react";
import { Grid, type GridColumnDef, type GridColumnPinningState } from "@niano/gridly";
import { createPeople, peopleColumns } from "@/components/demos/people";

type Row = { id: string; name: string; team: string; score: number };
const team: Row[] = [
  ["Maya Chen", "Design", 92],
  ["Jon Bell", "Platform", 78],
  ["Priya Shah", "Data", 88],
  ["Luca Rossi", "Platform", 64],
  ["Noor Haddad", "Product", 81],
  ["Sam Okafor", "Design", 73],
  ["Elena Voss", "Data", 95],
].map(([name, t, score], i) => ({
  id: `m${i}`,
  name: name as string,
  team: t as string,
  score: score as number,
}));
const columns: GridColumnDef<Row>[] = [
  { id: "name", header: "Name", width: 190, editable: true },
  { id: "team", header: "Team", width: 160, editable: true },
  {
    id: "score",
    header: "Score",
    width: 130,
    editable: true,
    editor: "number",
    validate: (v) => (typeof v === "number" && v <= 100 ? null : "Score goes up to 100"),
  },
];
export function TryEdit() {
  const [sent, setSent] = useState(0);
  return (
    <div className="min-w-0">
      <div data-ui className="site-ui-fragment home-edit bg-card">
        <Grid
          data={team}
          columns={columns}
          getRowId={(r) => r.id}
          aria-label="Scores"
          className="demo-grid"
          onSubmit={({ changedRows }) => setSent(changedRows.length)}
        />
      </div>
      <p role="status" className="home-status">
        {sent
          ? `Saved ${sent} ${sent === 1 ? "row" : "rows"} in one request.`
          : "Change a few cells, then press Save."}
      </p>
    </div>
  );
}
const pinning: GridColumnPinningState = { left: ["name"], right: [] };
export function People() {
  const [rows] = useState(() => createPeople());
  return (
    <div data-ui className="site-ui-fragment min-w-0 bg-(--gridly-color-bg)">
      <Grid
        data={rows}
        columns={peopleColumns}
        getRowId={(r) => r.id}
        actions={false}
        aria-label="People"
        defaultColumnPinning={pinning}
        className="demo-grid"
      />
    </div>
  );
}
