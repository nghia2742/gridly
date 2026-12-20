"use client";

import { useState } from "react";
import { Grid, type GridColumnPinningState } from "@gridly/react";
import { createPeople, peopleColumns } from "@/components/demos/people";

const initialPinning: GridColumnPinningState = { left: ["name"], right: ["status"] };

/** More columns than fit, with one pinned on each side. */
export function ColumnsDemo() {
  const [rows, setRows] = useState(() => createPeople(40));
  return (
    <div data-ui className="site-ui-fragment min-w-0 bg-background p-2">
      <Grid
        data={rows}
        columns={peopleColumns}
        getRowId={(row) => row.id}
        onDataChange={setRows}
        defaultColumnPinning={initialPinning}
        className="demo-grid"
      />
    </div>
  );
}
