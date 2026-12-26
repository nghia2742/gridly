"use client";

import { useRef, useState } from "react";
import { Grid, type GridToolbarItem } from "@niano/gridly";
import { getOrderId, orderColumns, orders, type Order } from "@/components/demos/orders";
import { LineIcon } from "@/components/line-icon";
import { Button } from "@/components/ui/button";

const WIDTHS = [
  { name: "Full", width: undefined },
  { name: "820 px", width: 820 },
  { name: "600 px", width: 600 },
  { name: "Phone", width: 360 },
];

/** The grid's own bar at several widths, with one button and one menu item of the app. */
export function ToolbarDemo() {
  const [width, setWidth] = useState<number>();
  const [message, setMessage] = useState("");
  const added = useRef(0);
  const toolbar: GridToolbarItem[] = [
    "default",
    "|",
    {
      id: "print",
      label: "Print",
      icon: <LineIcon name="notes" />,
      onSelect: () => setMessage("Your Print button was pressed."),
    },
  ];

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div role="group" aria-label="Width of the grid" className="flex flex-wrap gap-1.5">
        {WIDTHS.map((entry) => (
          <Button
            key={entry.name}
            type="button"
            variant="secondary"
            aria-pressed={entry.width === width}
            className={entry.width === width ? "ring-2 ring-ring" : undefined}
            onClick={() => setWidth(entry.width)}
          >
            {entry.name}
          </Button>
        ))}
      </div>
      {/* A width that is more than the page has scrolls sideways, so that it stays true. */}
      <div className="min-w-0 overflow-x-auto">
        <div
          data-ui
          data-testid="toolbar-frame"
          className="site-ui-fragment min-w-0 bg-background p-2"
          style={{ width }}
        >
          <Grid<Order>
            data={orders}
            columns={orderColumns}
            getRowId={getOrderId}
            createRow={() => ({
              id: `new${++added.current}`,
              customer: "",
              status: "open",
              due: "2026-02-01",
              price: 0,
              tax: 0.1,
            })}
            onSubmit={() => {}}
            selectableRows
            toolbar={toolbar}
            rowMenu={({ rowIds }) => [
              {
                id: "open",
                label: "Open order",
                onSelect: () => setMessage(`Open order: ${rowIds.join(", ")}`),
              },
            ]}
            aria-label="Orders with a toolbar"
            className="demo-grid"
            height={300}
          />
        </div>
      </div>
      <p role="status" className="text-sm text-muted-foreground">
        {message}
      </p>
    </div>
  );
}
