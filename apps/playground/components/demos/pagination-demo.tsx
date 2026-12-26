"use client";

import { Grid } from "@niano/gridly";
import { getOrderId, orderColumns, orders, type Order } from "@/components/demos/orders";

const manyOrders: Order[] = Array.from({ length: 48 }, (_, index) => ({
  ...orders[index % orders.length]!,
  id: `p${index + 1}`,
  customer: `Customer ${index + 1}`,
}));

/** A form over several pages: one draft, one save. */
export function PaginationDemo() {
  return (
    <div data-ui className="site-ui-fragment flex min-w-0 flex-col gap-2 bg-background p-2">
      <Grid<Order>
        data={manyOrders}
        columns={orderColumns}
        getRowId={getOrderId}
        onSubmit={() => {}}
        selectableRows
        defaultPagination={{ pageIndex: 0, pageSize: 10 }}
        pageSizeOptions={[10, 20, 50]}
        aria-label="Orders in pages"
        className="demo-grid"
        height={400}
      />
    </div>
  );
}
