"use client";

import { Grid, useGridForm } from "@niano/gridly";
import { getOrderId, orderColumns, orders, type Order } from "@/components/demos/orders";
import { Button } from "@/components/ui/button";

/** An editable grid, so the find bar offers Replace too. */
export function FindDemo() {
  const form = useGridForm<Order>({
    initialData: orders,
    columns: orderColumns,
    getRowId: getOrderId,
  });
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div data-ui className="site-ui-fragment min-w-0 bg-background p-2">
        <Grid<Order>
          {...form.gridProps}
          aria-label="Orders to search"
          className="demo-grid"
          height={340}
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
          {form.changes.length === 1 ? "1 changed cell" : `${form.changes.length} changed cells`}
        </p>
      </div>
    </div>
  );
}
