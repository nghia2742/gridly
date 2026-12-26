"use client";

import { useState } from "react";
import { Grid } from "@niano/gridly";
import { getOrderId, orderColumns, orders } from "@/components/demos/orders";
import { Button } from "@/components/ui/button";

type View = "loading" | "empty" | "rows";

const views: Array<[View, string]> = [
  ["loading", "Loading"],
  ["empty", "Empty"],
  ["rows", "With rows"],
];

/** The three states of a grid that waits for its rows. */
export function LoadingDemo() {
  const [view, setView] = useState<View>("loading");
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div role="group" aria-label="State of the grid" className="flex flex-wrap gap-2">
        {views.map(([value, label]) => (
          <Button
            key={value}
            type="button"
            variant={value === view ? "default" : "secondary"}
            aria-pressed={value === view}
            onClick={() => setView(value)}
          >
            {label}
          </Button>
        ))}
      </div>
      <div data-ui className="site-ui-fragment min-w-0 bg-background p-2">
        <Grid
          data={view === "rows" ? orders : []}
          columns={orderColumns}
          getRowId={getOrderId}
          actions={false}
          loading={view === "loading"}
          emptyState={<p>No orders yet.</p>}
          aria-label="Orders to load"
          className="demo-grid"
          height={260}
        />
      </div>
    </div>
  );
}
