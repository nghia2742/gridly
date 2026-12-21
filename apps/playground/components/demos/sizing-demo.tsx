"use client";

import { useState } from "react";
import { Grid } from "@niano/gridly";
import { createPeople, peopleColumns } from "@/components/demos/people";

const heights = [
  { label: "240", value: 240 },
  { label: '"50vh"', value: "50vh" },
  { label: "400 (default)", value: 400 },
] as const;

/** One grid whose `height` prop can be switched. */
export function SizingDemo() {
  const [rows] = useState(() => createPeople(1_000));
  const [index, setIndex] = useState(0);
  return (
    <div className="flex flex-col gap-3">
      <label className="flex items-center gap-3 text-sm">
        <code>height</code>
        <select
          className="h-9 rounded-md border border-border bg-background px-2 text-sm"
          value={index}
          onChange={(event) => setIndex(Number(event.target.value))}
        >
          {heights.map((height, position) => (
            <option key={height.label} value={position}>
              {height.label}
            </option>
          ))}
        </select>
      </label>
      <div data-ui className="site-ui-fragment min-w-0 bg-background p-2">
        <Grid
          data={rows}
          columns={peopleColumns}
          getRowId={(row) => row.id}
          actions={false}
          aria-label="People, 1,000 rows"
          height={heights[index]?.value ?? 400}
          className="demo-grid"
        />
      </div>
    </div>
  );
}
