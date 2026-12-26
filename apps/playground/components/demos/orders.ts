import type { GridColumnDef } from "@niano/gridly";

/** The rows of the demos about filters, row selection, totals and texts. */
export type Order = {
  id: string;
  customer: string;
  status: string;
  due: string;
  price: number;
  tax: number;
};

export const orderStatuses = [
  { value: "open", label: "Open" },
  { value: "paid", label: "Paid" },
  { value: "late", label: "Late" },
];

const order = (
  id: number,
  customer: string,
  status: string,
  due: string,
  price: number,
  tax: number,
): Order => ({ id: `o${id}`, customer, status, due, price, tax });

export const orders: Order[] = [
  order(1, "Maya Chen", "open", "2026-02-01", 120, 0.1),
  order(2, "Jon Bell", "paid", "2026-01-12", 80.5, 0.08),
  order(3, "Priya Shah", "late", "2025-12-20", 240, 0.1),
  order(4, "Luca Rossi", "open", "2026-02-14", 64.25, 0.22),
  order(5, "Noor Haddad", "paid", "2026-01-30", 310, 0.05),
  order(6, "Sam Okafor", "open", "2026-03-02", 95, 0.075),
];

export const orderColumns: GridColumnDef<Order>[] = [
  { id: "customer", header: "Customer", width: 150, editable: true, filterable: true },
  {
    id: "status",
    header: "Status",
    width: 110,
    editable: true,
    filterable: true,
    editor: "select",
    options: orderStatuses,
  },
  { id: "due", header: "Due", width: 140, editable: true, filterable: true, editor: "date" },
  {
    id: "price",
    header: "Price",
    width: 120,
    editable: true,
    filterable: true,
    editor: "number",
    format: { style: "currency", currency: "USD" },
  },
  {
    id: "tax",
    header: "Tax",
    width: 100,
    editable: true,
    filterable: true,
    editor: "number",
    format: { style: "percent" },
  },
];

export const getOrderId = (row: Order) => row.id;
