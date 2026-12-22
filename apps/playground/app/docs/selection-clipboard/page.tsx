import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection, DocsTable, Keys } from "@/components/docs/docs-page";
import { SelectionTour } from "@/components/docs/selection-tour";

export const metadata: Metadata = {
  title: "Selection and clipboard",
  description: "Select cells in Gridly, and copy, cut and paste to and from a spreadsheet.",
};

const stateCode = `import { useState } from "react";
import {
  Grid,
  type CellAddress,
  type GridCellSelectionState,
  type GridColumnDef,
} from "@niano/gridly";

type Member = { id: string; name: string };

const columns: GridColumnDef<Member>[] = [{ id: "name", header: "Name" }];

export function MembersGrid({ rows }: { rows: Member[] }) {
  const [activeCell, setActiveCell] = useState<CellAddress | null>(null);
  const [cellSelection, setCellSelection] =
    useState<GridCellSelectionState>([]);

  return (
    <Grid
      data={rows}
      columns={columns}
      getRowId={(row) => row.id}
      activeCell={activeCell}
      onActiveCellChange={setActiveCell}
      cellSelection={cellSelection}
      onCellSelectionChange={setCellSelection}
    />
  );
}`;

export default function SelectionClipboardDocsPage() {
  return (
    <DocsPage
      title="Selection and clipboard"
      lead="Select cells with the mouse, keyboard or touch, then copy, cut and paste them, also to and from a spreadsheet."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Then cut a Score: the empty cell is marked as an error, because it needs a number.
        </DemoCaption>
        <SelectionTour />
      </DocsSection>

      <DocsSection title="Active cell and selection">
        <p>
          The active cell has focus; copy, cut, paste and fill use the selection. Clicks and arrows move both; extending a range keeps the active cell.
        </p>
        <DocsTable
          head={["To select", "Do this"]}
          rows={[
            ["One cell", "Click it, or use the arrow keys."],
            [
              "A range",
              <>
                Drag across cells, <Keys>Shift + click</Keys> the opposite corner, or press{" "}
                <Keys>Shift + Arrow keys</Keys>. Dragging past the edge scrolls.
              </>,
            ],
            [
              "Several ranges",
              <>
                <Keys>Ctrl/Cmd</Keys> + click or drag. On a selected cell it removes it.
              </>,
            ],
            ["Nothing", <Keys key="keys">Escape</Keys>],
            ["One cell, by touch", "Tap it; tap again to edit. A swipe scrolls."],
            ["A range, by touch", "Press and hold for half a second, then drag."],
          ]}
        />
        <p>
          Ranges are stored by row and column ID, so they survive sorting and moved columns. A
          filtered-out corner returns with its row. All keys:{" "}
          <Link href="/docs/keyboard">Keyboard shortcuts</Link>.
        </p>
      </DocsSection>

      <DocsSection title="Copy, cut and paste">
        <p>
          The clipboard holds tab-separated text (TSV), as spreadsheets use. A cut or a paste is one
          change to the draft and one undo step.
        </p>
        <DocsTable
          head={["Action", "What happens"]}
          rows={[
            ["Copy", "Takes the selected cells, read-only ones too."],
            [
              "Cut",
              "Empties the cells and unticks checkboxes. A column that rejects empty marks an error.",
            ],
            [
              "Paste",
              "Starts at the selection's top-left cell. Data past the last row or column is left out; no rows are added.",
            ],
            [
              "Paste checks",
              "Text becomes a number, or a select or checkbox value. An invalid value is pasted anyway, marked with its reason.",
            ],
            [
              "Read-only columns",
              "Never changed. If no target cell can change, the grid says so.",
            ],
          ]}
        />
        <p>
          Clipboard errors show in the grid for three seconds and are announced to screen readers. Paste needs no permission, even on plain HTTP. Copy and cut need HTTPS or localhost; elsewhere an older browser command is tried, and may fail with an error.
        </p>
      </DocsSection>

      <DocsSection title="Read the state in your app">
        <p>
          Pass <code>activeCell</code> and <code>cellSelection</code> to own them, or only the callbacks to listen. Changing <code>activeCell</code> scrolls to it without taking focus.
        </p>
        <CodeBlock title="members-grid.tsx" code={stateCode} />
        <p>
          See <Link href="/docs/controlled-state">Controlled state</Link>. To repeat values over
          more cells, see <Link href="/docs/fill-undo">Fill &amp; undo</Link>.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
