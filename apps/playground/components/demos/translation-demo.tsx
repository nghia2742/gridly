"use client";

import { useState } from "react";
import { Grid, type GridColumnDef } from "@niano/gridly";
import { getOrderId, orderColumns, orders, type Order } from "@/components/demos/orders";
import { vietnamese } from "@/components/demos/vietnamese";
import { Button } from "@/components/ui/button";

type Language = "en" | "vi";

const headers: Record<string, string> = {
  customer: "Khách hàng",
  status: "Trạng thái",
  due: "Đến hạn",
  price: "Giá",
  tax: "Thuế",
};
const statuses: Record<string, string> = { open: "Đang mở", paid: "Đã trả", late: "Trễ hạn" };

const vietnameseColumns: GridColumnDef<Order>[] = orderColumns.map((column) => ({
  ...column,
  header: headers[column.id],
  locale: "vi-VN",
  ...(column.options === undefined
    ? {}
    : {
        options: Object.entries(statuses).map(([value, label]) => ({ value, label })),
      }),
}));

let added = 0;
const createOrder = (): Order => ({
  id: `new${++added}`,
  customer: "",
  status: "open",
  due: "2026-02-01",
  price: 0,
  tax: 0.1,
});

/** One grid in English or Vietnamese. */
export function TranslationDemo() {
  const [language, setLanguage] = useState<Language>("vi");
  const inVietnamese = language === "vi";
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div role="group" aria-label="Language of the grid" className="flex gap-2">
        {(["vi", "en"] as const).map((value) => (
          <Button
            key={value}
            type="button"
            variant={value === language ? "default" : "secondary"}
            aria-pressed={value === language}
            onClick={() => setLanguage(value)}
          >
            {value === "vi" ? "Tiếng Việt" : "English"}
          </Button>
        ))}
      </div>
      <div
        data-ui
        lang={language}
        className="site-ui-fragment flex min-w-0 flex-col gap-2 bg-background p-2"
      >
        <Grid<Order>
          key={language}
          data={orders}
          columns={inVietnamese ? vietnameseColumns : orderColumns}
          getRowId={getOrderId}
          createRow={createOrder}
          onSubmit={() => {}}
          {...(inVietnamese ? { labels: vietnamese } : {})}
          aria-label={inVietnamese ? "Đơn hàng" : "Orders to translate"}
          className="demo-grid"
          height={400}
        />
      </div>
    </div>
  );
}
