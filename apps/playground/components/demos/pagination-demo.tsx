"use client";

import { useState } from "react";
import { Grid, GridErrorList, useGridForm } from "@niano/gridly";
import { getOrderId, orderColumns, orders, type Order } from "@/components/demos/orders";
import { Button } from "@/components/ui/button";

const manyOrders: Order[] = Array.from({ length: 48 }, (_, index) => ({
  ...orders[index % orders.length]!,
  id: `p${index + 1}`,
  customer: `Customer ${index + 1}`,
}));

/** A form over several pages: one draft, one save. */
export function PaginationDemo() {
  const [message, setMessage] = useState("");
  const form = useGridForm<Order>({
    initialData: manyOrders,
    columns: orderColumns,
    getRowId: getOrderId,
    onSubmit: ({ changes }) => {
      setMessage(`Saved ${changes.length} ${changes.length === 1 ? "cell" : "cells"}.`);
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div data-ui className="site-ui-fragment min-w-0 bg-background p-2">
        <Grid<Order>
          {...form.gridProps}
          aria-label="Orders in pages"
          className="demo-grid"
          height={400}
          selectableRows
          defaultPagination={{ pageIndex: 0, pageSize: 10 }}
          pageSizeOptions={[10, 20, 50]}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          disabled={!form.isDirty || form.isSubmitting}
          onClick={() => void form.submit()}
        >
          Save changes
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={!form.canUndo}
          onClick={() => form.undo()}
        >
          Undo
        </Button>
        <p role="status" className="text-sm text-muted-foreground">
          {form.isDirty ? `${form.changes.length} changed` : message}
        </p>
      </div>
      <GridErrorList form={form} />
    </div>
  );
}
