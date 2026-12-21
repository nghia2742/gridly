"use client";

import { useState } from "react";
import { Grid, type GridColumnPinningState } from "@niano/gridly";
import { createPeople, peopleColumns } from "@/components/demos/people";

const initialPinning: GridColumnPinningState = { left: ["name"], right: ["status"] };

/** More columns than fit, with one pinned on each side. */
export function ColumnsDemo() {
  const [rows] = useState(() => createPeople(40));
  return (
    <div data-ui className="site-ui-fragment min-w-0 bg-background p-2">
      <Grid
        data={rows}
        columns={peopleColumns}
        getRowId={(row) => row.id}
        actions={false}
        aria-label="People with pinned columns"
        defaultColumnPinning={initialPinning}
        className="demo-grid"
      />
    </div>
  );
}
