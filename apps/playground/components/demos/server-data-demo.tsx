"use client";

import { useState } from "react";
import { Grid, useGridServerData, type GridColumnDef } from "@niano/gridly";
import { createFakeServer, type ServerOrder } from "@/components/demos/fake-server";
import { orderStatuses } from "@/components/demos/orders";
import { Button } from "@/components/ui/button";

const columns: GridColumnDef<ServerOrder>[] = [
  { id: "number", header: "Order", width: 105, editor: "number", filterable: true },
  { id: "customer", header: "Customer", width: 170, editable: true, filterable: true },
  {
    id: "status",
    header: "Status",
    width: 130,
    editable: true,
    filterable: true,
    editor: "select",
    options: orderStatuses,
  },
  {
    id: "price",
    header: "Price",
    width: 190,
    editable: true,
    filterable: true,
    editor: "number",
    format: { style: "currency", currency: "USD" },
    summary: "sum",
  },
];

const count = (value: number) => value.toLocaleString("en-US");

/** 20,000 orders on a pretend server that answers slowly, and not at all when told to. */
export function ServerDataDemo() {
  const [server] = useState(createFakeServer);
  const [down, setDown] = useState(false);
  const [saved, setSaved] = useState<number[]>([]);
  const orders = useGridServerData<ServerOrder>({
    getRows: (request) => server.getRows(request),
    getRowId: (row) => row.id,
  });

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant={down ? "default" : "secondary"}
          aria-pressed={down}
          onClick={() => {
            server.down = !down;
            setDown(!down);
          }}
        >
          Make requests fail
        </Button>
        <Button type="button" variant="secondary" onClick={orders.refresh}>
          Load again
        </Button>
        <p data-testid="server-state" className="text-sm text-muted-foreground tabular-nums">
          {orders.rowCount === null ? "No rows yet" : `${count(orders.rowCount)} orders`}
          {`, ${count(orders.rows.length)} loaded`}
          {saved.length > 0 ? `. The server saved order ${saved.join(", ")}` : ""}
        </p>
      </div>
      <div data-ui className="site-ui-fragment flex min-w-0 flex-col gap-2 bg-background p-2">
        <Grid<ServerOrder>
          {...orders.gridProps}
          columns={columns}
          onSubmit={async ({ changedRows }) => {
            await server.save(changedRows);
            setSaved(changedRows.map((row) => row.number));
          }}
          aria-label="Orders on a server"
          className="demo-grid"
          height={380}
        />
      </div>
    </div>
  );
}
