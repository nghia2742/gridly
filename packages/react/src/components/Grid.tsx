"use client";

import { tableFeatures, useTable, type ColumnDef, type RowData } from "@tanstack/react-table";
import type { ReactNode } from "react";
import { resolveRowId } from "@gridly/core";
import type { GridColumnDef } from "./types.js";

const features = tableFeatures({});

/**
 * Initial public React Grid component.
 *
 * Renders headers and rows through the verified TanStack Table V9 adapter
 * (core features only; sorting/filtering/selection features are added by
 * their own issues). Consumer-owned data is never mutated; row IDs follow the
 * core identity contract (GRID-004).
 */
export function Grid<TData extends RowData>({
  data,
  columns,
  getRowId,
  className,
}: {
  data: TData[];
  columns: GridColumnDef[];
  getRowId?: (row: TData, index: number) => string;
  className?: string;
}): ReactNode {
  const tableColumns = columns.map(
    (column) =>
      ({
        accessorKey: column.accessorKey ?? column.id,
        id: column.id,
        header: column.header,
      }) as ColumnDef<typeof features, RowData, unknown>,
  );
  const table = useTable({
    features,
    columns: tableColumns as ColumnDef<typeof features, RowData, unknown>[],
    data,
    getRowId: (row: RowData, index: number) => resolveRowId(row as TData, index, getRowId),
  });

  return (
    <div className={className}>
      <table className="gridly-table">
        <thead>
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => (
                <th key={header.id} scope="col">
                  {header.isPlaceholder ? null : (header.column.columnDef.header as ReactNode)}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id}>
              {row.getAllCells().map((cell) => (
                <td key={cell.id}>{cell.getValue() as ReactNode}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
