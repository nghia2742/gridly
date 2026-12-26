"use client";

import { Grid, type GridColumnDef } from "@niano/gridly";
import { getOrderId, orderColumns, orders, type Order } from "@/components/demos/orders";

const columns: GridColumnDef<Order>[] = orderColumns.map((column) => {
  if (column.id === "customer") return { ...column, summary: "count" };
  if (column.id === "status") {
    return {
      ...column,
      summary: (rows: Order[]) => `${rows.filter((row) => row.status === "late").length} late`,
    };
  }
  if (column.id === "price") return { ...column, summary: "sum" };
  if (column.id === "tax") return { ...column, summary: "average" };
  return column;
});

/** A count, a sum, an average and a total of your own. */
export function TotalsDemo() {
  return (
    <div data-ui className="site-ui-fragment min-w-0 bg-background p-2">
      <Grid<Order>
        data={orders}
        columns={columns}
        getRowId={getOrderId}
        onSubmit={() => {}}
        aria-label="Orders with totals"
        className="demo-grid"
        height={400}
      />
    </div>
  );
}
