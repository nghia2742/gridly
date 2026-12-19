"use client";

import { useTanStackTablePoC, useTanStackVirtualPoC } from "@gridly/react/poc";
import { useRef } from "react";

const rows = Array.from({ length: 100 }, (_, i) => ({
  id: `row-${i}`,
  firstName: `First ${i}`,
  lastName: `Last ${i}`,
  age: 20 + (i % 50),
}));

export default function PoCPage() {
  const table = useTanStackTablePoC(rows);
  const parentRef = useRef<HTMLDivElement>(null);
  const virtualizer = useTanStackVirtualPoC(rows.length, () => parentRef.current);

  const headerRows = table.getHeaderGroups().map((group) => (
    <tr key={group.id}>
      {group.headers.map((header) => (
        <th key={header.id}>{header.isPlaceholder ? null : header.column.columnDef.header as string}</th>
      ))}
    </tr>
  ));

  const bodyRows = virtualizer.getVirtualItems().map((virtualItem) => {
    const row = table.getRowModel().rows[virtualItem.index];
    if (!row) return null;
    return (
      <tr key={row.id}>
        {row.getAllCells().map((cell) => (
          <td key={cell.id}>{cell.getValue() as string}</td>
        ))}
      </tr>
    );
  });

  return (
    <main>
      <h1>TanStack PoC</h1>
      <table>
        <thead>{headerRows}</thead>
        <tbody>{bodyRows}</tbody>
      </table>
      <div ref={parentRef} style={{ height: "400px", overflow: "auto" }} />
    </main>
  );
}
