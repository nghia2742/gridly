"use client";

import { Grid, useGridForm, type GridColumnDef } from "@niano/gridly";
import { getOrderId, orderColumns, orders, type Order } from "@/components/demos/orders";
import { Button } from "@/components/ui/button";

const columns: GridColumnDef<Order>[] = orderColumns.map((column) => {
  if (column.id === "customer") return { ...column, summary: "count" };
  if (column.id === "price") return { ...column, group: "Amount", summary: "sum" };
  if (column.id === "tax") return { ...column, group: "Amount", summary: "average" };
  return column;
});

/** Selected rows with two actions, totals and a header group. */
export function OrdersDemo() {
  const form = useGridForm<Order>({ initialData: orders, columns, getRowId: getOrderId });
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div data-ui className="site-ui-fragment min-w-0 bg-background p-2">
        <Grid<Order>
          {...form.gridProps}
          aria-label="Orders"
          className="demo-grid"
          height={400}
          defaultRowSelection={["o1"]}
          renderSelectionActions={({ rowIds, clear }) => (
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                form.deleteRows(rowIds);
                clear();
              }}
            >
              Delete
            </Button>
          )}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="secondary"
          disabled={!form.canUndo}
          onClick={() => form.undo()}
        >
          Undo
        </Button>
        <p role="status" className="text-sm text-muted-foreground">
          {form.data.length} orders
        </p>
      </div>
    </div>
  );
}
