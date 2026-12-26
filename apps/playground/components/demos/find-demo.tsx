"use client";

import { Grid } from "@niano/gridly";
import { getOrderId, orderColumns, orders, type Order } from "@/components/demos/orders";

/** An editable grid, so the find bar offers Replace too. */
export function FindDemo() {
  return (
    <div data-ui className="site-ui-fragment min-w-0 bg-background p-2">
      <Grid<Order>
        data={orders}
        columns={orderColumns}
        getRowId={getOrderId}
        onSubmit={() => {}}
        aria-label="Orders to search"
        className="demo-grid"
        height={340}
      />
    </div>
  );
}
