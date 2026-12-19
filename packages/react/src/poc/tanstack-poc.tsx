import { useMemo } from "react";
import {
  createColumnHelper,
  tableFeatures,
  useTable,
  type ColumnDef,
} from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";

type Person = {
  id: string;
  firstName: string;
  lastName: string;
  age: number;
};

const features = tableFeatures({});
const columnHelper = createColumnHelper<typeof features, Person>();

const defaultColumns = columnHelper.columns([
  columnHelper.accessor("id", { header: "ID" }),
  columnHelper.accessor("firstName", { header: "First name" }),
  columnHelper.accessor("lastName", { header: "Last name" }),
  columnHelper.accessor("age", { header: "Age" }),
]);

export function useTanStackTablePoC(data: Person[]) {
  const columns = useMemo(() => defaultColumns, []);
  const table = useTable({
    features,
    columns: columns as ColumnDef<typeof features, Person>[],
    data,
    getRowId: (row) => row.id,
  });
  return table;
}

export function useTanStackVirtualPoC(
  count: number,
  scrollElement: () => HTMLElement | null,
) {
  return useVirtualizer({
    count,
    getScrollElement: scrollElement,
    estimateSize: () => 35,
    overscan: 5,
  });
}
