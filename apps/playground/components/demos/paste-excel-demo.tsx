"use client";

import { useRef, useState } from "react";
import { Grid, type GridColumnDef } from "@niano/gridly";

type Order = { id: string; city: string; date: string; amount: number | string; code: string };

const columns: GridColumnDef<Order>[] = [
  { id: "city", header: "City", editable: true },
  { id: "date", header: "Date", editable: true, editor: "date", dateOrder: "dmy" },
  {
    id: "amount",
    header: "Amount",
    editable: true,
    editor: "number",
    format: { style: "currency", currency: "VND" },
    width: 170,
  },
  { id: "code", header: "Code", editable: true },
];

const empty: Order[] = [1, 2, 3].map((id) => ({
  id: String(id),
  city: "",
  date: "",
  amount: "",
  code: "",
}));

/** What the sheet holds, row by row. The second row of "Huế" is merged into the first. */
const sheet = [
  ["City", "Date", "Amount", "Code"],
  ["Huế", "01/02/2027", "1.234.567đ", "  A-001  "],
  ["", "3 thg 2, 2027", "250.000đ", "A-002"],
  ["Đà Nẵng", "13/02/2027", "chưa rõ", "A-003"],
];

export function PasteExcelDemo() {
  const grid = useRef<HTMLDivElement>(null);
  const table = useRef<HTMLTableElement>(null);
  const [round, setRound] = useState(0);

  const paste = () => {
    const cell = grid.current?.querySelector<HTMLElement>("tbody td.gridly-cell");
    if (!cell || !table.current) return;
    const data = new DataTransfer();
    data.setData("text/plain", sheet.map((row) => row.join("\t")).join("\n"));
    data.setData("text/html", table.current.outerHTML);
    cell.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 }));
    cell.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, button: 0 }));
    cell.focus();
    // A turn later, when the grid knows the cell.
    setTimeout(() =>
      cell.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true })),
    );
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-x-auto">
        <table ref={table} className="border-collapse text-sm">
          <tbody>
            {sheet.map((row, index) => (
              <tr key={index}>
                {row.map((text, column) =>
                  column === 0 && index === 2 ? null : (
                    <td
                      key={column}
                      rowSpan={column === 0 && index === 1 ? 2 : undefined}
                      className="whitespace-pre border px-2.5 py-1"
                    >
                      {text}
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex gap-3">
        <button type="button" className="rounded-md border px-3 py-2 font-semibold" onClick={paste}>
          Paste it into the grid
        </button>
        <button
          type="button"
          className="rounded-md border px-3 py-2"
          onClick={() => setRound(round + 1)}
        >
          Reset
        </button>
      </div>
      <div ref={grid}>
        <Grid
          key={round}
          data={empty}
          columns={columns}
          getRowId={(row) => row.id}
          locale="vi-VN"
          height={260}
        />
      </div>
    </div>
  );
}
