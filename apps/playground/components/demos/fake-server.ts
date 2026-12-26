import type { GridFilterCondition, GridServerRequest, GridServerResult } from "@niano/gridly";
import { wait } from "@/components/demos/form-demo";
import { orderStatuses } from "@/components/demos/orders";

/** A row of the pretend server. */
export type ServerOrder = {
  id: string;
  number: number;
  customer: string;
  status: string;
  price: number;
};

const ROW_COUNT = 20_000;
/** How long an answer takes, in milliseconds. */
const LATENCY = 350;

const customers = [
  "Maya Chen",
  "Jon Bell",
  "Priya Shah",
  "Luca Rossi",
  "Noor Haddad",
  "Sam Okafor",
];

function createOrders(): ServerOrder[] {
  return Array.from({ length: ROW_COUNT }, (_, index) => ({
    id: `o${index + 1}`,
    number: index + 1,
    customer: customers[(index * 7) % customers.length]!,
    status: orderStatuses[(index * 5 + (index >> 3)) % orderStatuses.length]!.value,
    price: 20 + ((index * 137) % 9_800) / 10,
  }));
}

/** One filter of the grid, as the `where` of a database would apply it. */
export function matches(cell: string | number, filter: unknown): boolean {
  const text = String(cell).toLowerCase();
  // A plain string means "contains".
  if (typeof filter === "string") return text.includes(filter.toLowerCase());
  const condition = filter as GridFilterCondition;
  switch (condition.operator) {
    case "anyOf":
      return condition.values.length === 0 || condition.values.includes(cell);
    case "between":
      return (
        (condition.from === null || cell >= condition.from) &&
        (condition.to === null || cell <= condition.to)
      );
    case "empty":
      return text === "";
    case "notEmpty":
      return text !== "";
  }
  const { value } = condition;
  switch (condition.operator) {
    case "equals":
      return text === String(value).toLowerCase();
    case "notEquals":
      return text !== String(value).toLowerCase();
    case "startsWith":
      return text.startsWith(String(value).toLowerCase());
    case "notContains":
      return !text.includes(String(value).toLowerCase());
    case "greaterThan":
      return cell > value;
    case "greaterThanOrEqual":
      return cell >= value;
    case "lessThan":
      return cell < value;
    case "lessThanOrEqual":
      return cell <= value;
    default:
      return text.includes(String(value).toLowerCase());
  }
}

/** A table on a server, played by the browser: it waits, sorts, filters and can be out of order. */
export function createFakeServer() {
  let orders: ServerOrder[] | undefined;
  // Made on the first request, so a page that only shows the demo's code pays nothing.
  const table = () => (orders ??= createOrders());
  return {
    /** While true, every request is answered with an error. */
    down: false,
    async getRows({
      start,
      end,
      sorting,
      filters,
      signal,
    }: GridServerRequest): Promise<GridServerResult<ServerOrder>> {
      await wait(LATENCY, signal);
      if (this.down) throw new Error("The server is down");
      const found = table().filter((order) =>
        filters.every(({ id, value }) => matches(order[id as keyof ServerOrder], value)),
      );
      // The order number is unique: without it at the end, rows with the same price could change
      // places between two requests.
      const order = [...sorting, { id: "number", desc: false }];
      found.sort((a, b) => {
        for (const { id, desc } of order) {
          const [left, right] = [a[id as keyof ServerOrder], b[id as keyof ServerOrder]];
          if (left !== right) return left < right === desc ? 1 : -1;
        }
        return 0;
      });
      const price = found.reduce((sum, { price }) => sum + Math.round(price * 100), 0) / 100;
      return { rows: found.slice(start, end), rowCount: found.length, totals: { price } };
    },
    async save(changedRows: ServerOrder[]): Promise<void> {
      await wait(LATENCY);
      if (this.down) throw new Error("The server is down");
      const saved = new Map(changedRows.map((order) => [order.id, order]));
      orders = table().map((order) => saved.get(order.id) ?? order);
    },
  };
}
