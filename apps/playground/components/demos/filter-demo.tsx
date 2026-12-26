"use client";

import { useState } from "react";
import { Grid, type GridColumnFiltersState, type GridSortingState } from "@niano/gridly";
import { getOrderId, orderColumns, orders } from "@/components/demos/orders";
import { Button } from "@/components/ui/button";

const show = (value: unknown[]) => (value.length === 0 ? "[]" : JSON.stringify(value));

/** One column of each filter kind, and the state the app receives. */
export function FilterDemo() {
  const [sorting, setSorting] = useState<GridSortingState>([]);
  const [columnFilters, setColumnFilters] = useState<GridColumnFiltersState>([]);
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="secondary"
          onClick={() =>
            setColumnFilters([
              { id: "price", value: { operator: "greaterThan", value: 90 } },
              { id: "status", value: { operator: "anyOf", values: ["open", "late"] } },
            ])
          }
        >
          Unpaid over $90
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            setSorting([]);
            setColumnFilters([]);
          }}
        >
          Clear
        </Button>
      </div>
      <div data-ui className="site-ui-fragment min-w-0 bg-background p-2">
        <Grid
          data={orders}
          columns={orderColumns}
          getRowId={getOrderId}
          actions={false}
          aria-label="Orders to filter"
          className="demo-grid"
          height={400}
          sorting={sorting}
          onSortingChange={setSorting}
          columnFilters={columnFilters}
          onColumnFiltersChange={setColumnFilters}
        />
      </div>
      <dl className="flex flex-col gap-1 rounded-lg bg-secondary px-3 py-2 text-[13px] [overflow-wrap:anywhere]">
        <div>
          <dt className="inline text-muted-foreground">sorting: </dt>
          <dd className="inline">{show(sorting)}</dd>
        </div>
        <div>
          <dt className="inline text-muted-foreground">columnFilters: </dt>
          <dd className="inline">{show(columnFilters)}</dd>
        </div>
      </dl>
    </div>
  );
}
