"use client";

import { useRef, useState } from "react";
import { Grid, type GridCellSelectionState, type GridColumnDef } from "@niano/gridly";
import { Keys } from "@/components/keys";
import { Button } from "@/components/ui/button";

type Product = { id: string; name: string; price: number; stock: number };

const initialProducts: Product[] = [
  { id: "p1", name: "Oak stool", price: 120, stock: 14 },
  { id: "p2", name: "Reading lamp", price: 68, stock: 40 },
  { id: "p3", name: "Wall shelf", price: 54, stock: 9 },
  { id: "p4", name: "Linen cushion", price: 32, stock: 75 },
  { id: "p5", name: "Side table", price: 145, stock: 6 },
  { id: "p6", name: "Coat rack", price: 88, stock: 21 },
  { id: "p7", name: "Desk tray", price: 26, stock: 110 },
  { id: "p8", name: "Plant stand", price: 47, stock: 33 },
  { id: "p9", name: "Door mat", price: 38, stock: 52 },
  { id: "p10", name: "Bath stool", price: 74, stock: 18 },
];

const newPrices = [
  ["129", "20"],
  ["72", "36"],
  ["58", "24"],
  ["35", "60"],
  ["152", "12"],
];

const atLeast = (name: string, min: number) => (value: unknown) =>
  typeof value === "number" && value >= min ? null : `${name} must be ${min} or more`;

const numberCell = (text: string) => <span className="block text-right tabular-nums">{text}</span>;

const columns: GridColumnDef<Product>[] = [
  { id: "name", header: "Product", width: 190 },
  {
    id: "price",
    header: "Price",
    width: 160,
    editable: true,
    editor: "number",
    validate: atLeast("Price", 1),
    cell: ({ value }) => numberCell(`$${String(value)}`),
  },
  {
    id: "stock",
    header: "Stock",
    width: 130,
    editable: true,
    editor: "number",
    validate: atLeast("Stock", 0),
    cell: ({ value }) => numberCell(String(value)),
  },
];

const firstPrice = { rowId: "p1", columnId: "price" };
const firstPriceSelected: GridCellSelectionState = [
  { anchorRowId: "p1", anchorColumnId: "price", focusRowId: "p1", focusColumnId: "price" },
];

/** A spreadsheet range to copy, and a grid to paste it into with the real clipboard. */
export function PasteDemo() {
  const [products] = useState(initialProducts);
  const [activeCell, setActiveCell] = useState<typeof firstPrice | null>(firstPrice);
  const [selection, setSelection] = useState(firstPriceSelected);
  const [withMistake, setWithMistake] = useState(false);
  const [copied, setCopied] = useState<"no" | "yes" | "failed">("no");
  const target = useRef<HTMLDivElement>(null);

  const cells = newPrices.map((row, index) =>
    withMistake && index === 2 ? ["ask Jon", row[1]] : row,
  );

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(cells.map((row) => row.join("\t")).join("\n"));
    } catch {
      setCopied("failed");
      return;
    }
    setCopied("yes");
    setActiveCell(firstPrice);
    setSelection(firstPriceSelected);
    // Ready for Ctrl+V: the first price cell takes the focus.
    target.current
      ?.querySelector<HTMLElement>('[role="row"][aria-rowindex="2"] [role="gridcell"]:nth-child(2)')
      ?.focus({ preventScroll: true });
  };

  return (
    <div className="grid items-start gap-x-6 gap-y-8 lg:grid-cols-12">
      <div className="flex flex-col gap-5 lg:col-span-6">
        <table data-ui className="sheet-range">
          <caption>New prices, in your spreadsheet</caption>
          <thead>
            <tr>
              <td />
              <th scope="col">C</th>
              <th scope="col">D</th>
            </tr>
          </thead>
          <tbody>
            {cells.map((row, index) => (
              <tr key={index}>
                <th scope="row">{index + 2}</th>
                {row.map((cell, column) => (
                  <td key={column}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <Button type="button" onClick={() => void copy()}>
            Copy these cells
          </Button>
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 text-base">
            <input
              type="checkbox"
              checked={withMistake}
              onChange={(event) => {
                setWithMistake(event.currentTarget.checked);
                setCopied("no");
              }}
              className="size-5 accent-primary"
            />
            Put a mistake in one price
          </label>
        </div>
        <p role="status" className="min-h-[3lh] max-w-[44ch] text-base">
          {copied === "yes" ? (
            <>
              Copied. Now press <Keys>Ctrl/Cmd + V</Keys>.
            </>
          ) : copied === "failed" ? (
            "The browser did not allow copying. Select cells in any spreadsheet and copy those."
          ) : withMistake ? (
            "Copy and paste again. A bad price stays in its cell, marked, so you can fix it."
          ) : (
            <>
              Then paste them into the table. <Keys>Ctrl/Cmd + Z</Keys> takes the whole paste back
              in one step.
            </>
          )}
        </p>
      </div>
      <div
        ref={target}
        data-ui
        className="site-ui-fragment min-w-0 bg-(--gridly-color-bg) lg:col-span-6"
      >
        <Grid
          data={products}
          columns={columns}
          getRowId={(row) => row.id}
          actions={false}
          aria-label="Products"
          activeCell={activeCell}
          onActiveCellChange={setActiveCell}
          cellSelection={selection}
          onCellSelectionChange={setSelection}
          className="demo-grid"
        />
      </div>
    </div>
  );
}
