"use client";

import { useState } from "react";
import { Grid, type GridColumnPinningState } from "@niano/gridly";
import { createPeople, peopleColumns } from "@/components/demos/people";

const pinning: GridColumnPinningState = { left: ["name"], right: [] };

/** Ten thousand rows. The limit in the headline is fixed: a live count flickers while scrolling. */
export function RowsDemo() {
  const [rows] = useState(() => createPeople());

  return (
    <>
      <h2
        id="rows-heading"
        className="site-scroll-enter text-[10vw] sm:text-[clamp(3.25rem,8.6vw,7.75rem)] leading-none font-bold tracking-[-0.05em]"
      >
        <span className="block">{rows.length.toLocaleString("en-US")} rows,</span>{" "}
        <span className="block">under 30 rendered</span>
      </h2>
      <p className="site-scroll-enter mt-6 mb-8 max-w-[56ch] text-lg leading-normal">
        Scroll the table: only the rows you can see, and a few around them, are in the document.
        Sorting and filtering still use all of them.
      </p>
      <div data-ui className="site-ui-fragment min-w-0 bg-(--gridly-color-bg)">
        <Grid
          data={rows}
          columns={peopleColumns}
          getRowId={(row) => row.id}
          actions={false}
          aria-label="People"
          defaultColumnPinning={pinning}
          className="demo-grid"
        />
      </div>
    </>
  );
}
