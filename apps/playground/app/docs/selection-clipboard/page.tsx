import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection, DocsTable, Keys } from "@/components/docs/docs-page";
import { DirectoryGridDemo } from "@/components/demos/directory-grid";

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

const columns: GridColumnDef<Member>[] = [{ id: "name", accessorKey: "name", header: "Name" }];

export function MembersGrid({ rows }: { rows: Member[] }) {
  const [activeCell, setActiveCell] = useState<CellAddress | null>(null);
  const [cellSelection, setCellSelection] = useState<GridCellSelectionState>([]);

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
      lead="Select cells with the mouse or the keyboard, then copy, cut and paste them, also to and from a spreadsheet."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Drag across a few cells and press <Keys>Ctrl/Cmd + C</Keys>, then paste them elsewhere. To
          try cut, use any cell; a column that needs a value marks the emptied cell as an error.
        </DemoCaption>
        <DirectoryGridDemo />
      </DocsSection>

      <DocsSection title="Active cell and selection">
        <p>
          The active cell is the one cell that has focus. The selection is the range that copy, cut,
          paste and fill work on. Clicking a cell or pressing an arrow key moves both together;
          extending a range leaves the active cell where it is.
        </p>
        <DocsTable
          head={["To select", "Do this"]}
          rows={[
            ["One cell", "Click it, or move to it with the arrow keys."],
            [
              "A range",
              <>
                Drag across cells, <Keys>Shift + click</Keys> the opposite corner, or press{" "}
                <Keys>Shift + Arrow keys</Keys>. Dragging past the edge scrolls the grid.
              </>,
            ],
            [
              "Several ranges",
              <>
                Hold <Keys>Ctrl/Cmd</Keys> and click or drag. The same on a selected cell takes it
                out of the selection.
              </>,
            ],
            ["Nothing", <Keys key="keys">Escape</Keys>],
          ]}
        />
        <p>
          On a touch screen, tap a cell to select it, and tap it again to edit it. A swipe scrolls.
          Press and hold for half a second, then drag, to select a range.
        </p>
        <p>
          The corners of a range are stored by row and column ID, so they stay on the same cells
          when rows are sorted or columns move. If a filter hides a corner, the range comes back
          with it. All keys are listed in <Link href="/docs/keyboard">Keyboard shortcuts</Link>.
        </p>
      </DocsSection>

      <DocsSection title="Copy, cut and paste">
        <p>
          The clipboard holds tab-separated text (TSV), the format spreadsheets use. Cut and paste
          change the draft in one step and are one undo step each.
        </p>
        <ul>
          <li>
            <strong>Paste</strong> starts at the top-left cell of the selection and fills as many
            cells as the clipboard has. Whatever goes past the last row or column is left out; a
            paste never adds rows.
          </li>
          <li>
            <strong>Paste checks every value first.</strong> Text for a number column is turned into
            a number, and for a select or checkbox into its value. An invalid value is still pasted, marked as an error with its reason, so a block can be fixed cell by cell.
          </li>
          <li>
            <strong>Cut</strong> replaces the cells with an empty string, or unticks a checkbox. If a column rejects an
            empty value, the cell is marked as an error until it is filled.
          </li>
          <li>
            <strong>Read-only columns</strong> are copied but never changed. If no cell in the
            target can change, the grid says so.
          </li>
        </ul>
        <p>
          Error messages show inside the grid for three seconds and are announced to screen readers.
          Paste uses the browser's own paste event, so it works on any page, including plain HTTP,
          without a permission prompt. Copy and cut use the Clipboard API, which browsers offer only
          on HTTPS or localhost; elsewhere they fall back to an older browser command, and the grid
          shows an error if that fails too.
        </p>
      </DocsSection>

      <DocsSection title="Read the state in your app">
        <p>
          Pass <code>activeCell</code> and <code>cellSelection</code> to keep them in your own
          state, or only the callbacks to listen. Changing <code>activeCell</code> from your app
          scrolls it into view but never takes focus from another element.
        </p>
        <CodeBlock title="members-grid.tsx" code={stateCode} />
        <p>
          <Link href="/docs/controlled-state">Controlled state</Link> has the rules all state props
          share. To repeat a selection over more cells, see{" "}
          <Link href="/docs/fill-undo">Fill &amp; undo</Link>.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
