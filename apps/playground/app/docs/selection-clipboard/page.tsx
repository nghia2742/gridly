import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection } from "@/components/docs/docs-page";
import { DirectoryGridDemo } from "@/components/demos/directory-grid";

export const metadata: Metadata = {
  title: "Selection and clipboard",
  description: "Gridly focus, range selection, keyboard navigation and TSV clipboard behavior.",
};

const stateCode = `import { useState } from "react";
import {
  Grid,
  type CellAddress,
  type GridCellSelectionState,
  type GridColumnDef,
} from "@gridly/react";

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

const shortcuts = [
  ["Arrow keys", "Move the active cell and the selection by visible row and column, clamping at the grid edges."],
  ["Enter", "Move down one row; activates the first cell when no cell is active."],
  ["F2", "Open the editor of the active cell when its column is editable."],
  ["Escape", "Clear active-cell focus and reset cell selection."],
  ["Shift + Arrow", "Extend the current selection range, keeping its anchor fixed, and scroll to its moving edge."],
  ["Tab / Shift + Tab", "Enter or leave the cells: the active cell, or else the first cell, is the tab stop."],
  ["Ctrl/Cmd + C", "Copy the selected cells as TSV."],
  ["Ctrl/Cmd + X", "Copy, then clear the selected editable cells in one onDataChange commit."],
  ["Ctrl/Cmd + V", "Validate and paste a TSV matrix from the top-left selected cell as one atomic change."],
  ["Ctrl/Cmd + Z", "Undo the last edit, cut, paste or fill in one step."],
  ["Ctrl/Cmd + Shift + Z, Ctrl/Cmd + Y", "Redo the step that was undone."],
];

export default function SelectionClipboardDocsPage() {
  return (
    <DocsPage
      title="Selection, keyboard and clipboard"
      lead="Focus, selection and editing are separate owners by design. Gridly keeps stable row and column identity through sorting and filtering, and exposes keyboard and clipboard interactions through the same typed grid."
    >
      <DocsSection title="Focus and selection">
        <p>
          A cell becomes active and takes DOM focus when pressed: it receives <code>gridly-cell-active</code>,{" "}
          <code>tabIndex=0</code> and <code>aria-current=&quot;true&quot;</code>. Mouse down selects
          a cell and dragging extends the range, scrolling the grid when you reach its edge; Shift+Arrow extends the current range from its anchor.
          A range has one active cell, so a selected cell is not necessarily active. Changing{" "}
          <code>activeCell</code> from your app scrolls it into view but never takes focus from
          another element.
        </p>
        <p>
          Both domains support controlled and uncontrolled ownership. Pass the controlled prop to
          keep state in your app; omit it and pass a <code>default*</code> prop to let Gridly own
          the state. Callbacks always receive the complete next value.
        </p>
        <CodeBlock title="controlled focus and selection" code={stateCode} />
      </DocsSection>

      <DocsSection title="Keyboard and clipboard">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Interaction</th>
                <th>Behavior</th>
              </tr>
            </thead>
            <tbody>
              {shortcuts.map(([key, behavior]) => (
                <tr key={key}>
                  <td>
                    <code>{key}</code>
                  </td>
                  <td>{behavior}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Clipboard operations use TSV with quoting for tabs, newlines, quotes and leading or
          trailing whitespace. Copy uses <code>navigator.clipboard.writeText</code> and falls back to{" "}
          <code>document.execCommand(&quot;copy&quot;)</code> only where the Clipboard API is missing; failures surface an
          accessible <code>role=&quot;alert&quot;</code> message instead of throwing. Paste
          validates every cell first and rejects all-or-nothing, so no partial changes are applied.
          Cut clears cells to an empty string, and is rejected as a whole if any cleared cell fails
          its column&apos;s validation, so number columns usually cannot be cut. Cut and paste skip
          columns without <code>editable: true</code>, and report an error when no cell can change.
          Undo never overwrites a value your app changed in the meantime; it reports an error
          instead. Grid shortcuts skip IME composition, text inputs and keys originating inside a custom
          editor, including portals.
        </p>
      </DocsSection>

      <DocsSection title="Drag to fill">
        <p>
          A selected range shows a small handle in its bottom-right corner. Drag it up, down, left
          or right to fill the cells next to the selection: one cell is copied, and several cells
          repeat as a pattern. The grid scrolls when you reach its edge, so a fill can cover rows
          that are not on screen yet.
        </p>
        <p>
          Releasing the pointer makes one <code>onDataChange</code> call and one undo step.{" "}
          <kbd>Escape</kbd> cancels without changing anything. Fill follows the same rules as paste:
          read-only cells are skipped, and one invalid value rejects the whole fill. Values are
          copied as they are; numbers do not count up.
        </p>
      </DocsSection>

      <DocsSection title="Working example">
        <DemoCaption>
          Click or drag across cells, press Shift+Arrow to extend, and try Ctrl/Cmd+C, X and V from
          a cell. Drag the handle in the corner of the selection to fill more cells.
          Ctrl/Cmd+Z takes back any change. Double-click a cell or press F2 to edit it. To try cut, select Team cells: the other
          columns reject an empty value.
        </DemoCaption>
        <DirectoryGridDemo showThemeToggle />
      </DocsSection>

      <DocsSection title="Related guides">
        <p>
          See <Link href="/docs/controlled-state">Controlled state</Link> for the full value/onChange
          contract and <Link href="/docs/csv">CSV import &amp; export</Link> for file-based
          serialization.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
