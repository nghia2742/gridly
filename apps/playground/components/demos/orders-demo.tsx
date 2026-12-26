"use client";

import { Grid, type GridColumnDef } from "@niano/gridly";
import { getOrderId, orderColumns, orders, type Order } from "@/components/demos/orders";

const columns: GridColumnDef<Order>[] = orderColumns.map((column) => {
  if (column.id === "customer") return { ...column, summary: "count" };
  if (column.id === "price") return { ...column, group: "Amount", summary: "sum" };
  if (column.id === "tax") return { ...column, group: "Amount", summary: "average" };
  return column;
});

/** Rows to tick and delete, totals and a header group. */
export function OrdersDemo() {
  return (
    <div data-ui className="site-ui-fragment min-w-0 bg-background p-2">
      <Grid<Order>
        data={orders}
        columns={columns}
        getRowId={getOrderId}
        onSubmit={() => {}}
        selectableRows
        defaultRowSelection={["o1"]}
        aria-label="Orders"
        className="demo-grid"
        height={400}
      />
    </div>
  );
}
