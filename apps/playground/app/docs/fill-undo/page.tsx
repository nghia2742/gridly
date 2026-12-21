import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection, Keys } from "@/components/docs/docs-page";
import { DirectoryGridDemo } from "@/components/demos/directory-grid";

export const metadata: Metadata = {
  title: "Fill and undo",
  description: "Drag to fill a range in Gridly, and undo or redo edits, pastes, cuts and fills.",
};

const keyCode = `const [rows, setRows] = useState(initialRows);
const [dataset, setDataset] = useState(0);

function loadRows(next: Member[]) {
  setRows(next);
  // A new key mounts a new grid and form, with an empty undo history.
  setDataset((current) => current + 1);
}

return (
  <Grid
    key={dataset}
    data={rows}
    columns={columns}
    getRowId={(row) => row.id}
    onSubmit={({ data }) => setRows(data)}
  />
);`;

export default function FillUndoDocsPage() {
  return (
    <DocsPage
      title="Fill and undo"
      lead="Drag the corner of a selection to repeat its values, and take any change back in one step."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Select a Team cell, drag the small square in its corner down a few rows, then press{" "}
          <Keys>Ctrl/Cmd + Z</Keys>.
        </DemoCaption>
        <DirectoryGridDemo />
      </DocsSection>

      <DocsSection title="Drag to fill">
        <p>
          A selected range shows a handle in its bottom-right corner. Drag it up, down, left or
          right: one cell is copied, and several cells repeat as a pattern. The grid scrolls when
          you reach its edge, so a fill can cover rows that are not on screen yet.
        </p>
        <ul>
          <li>Values are copied as they are. Numbers do not count up.</li>
          <li>
            Columns without <code>editable: true</code> are skipped. Rows hidden by a filter are
            left alone.
          </li>
          <li>
            Every value is written. Cells that reject it are marked as errors with their reason.
          </li>
          <li>
            Releasing the pointer makes one change to the draft and one undo step.{" "}
            <Keys>Escape</Keys> cancels the drag.
          </li>
        </ul>
        <p>
          The handle appears only when the grid has an editable column, one range is
          selected, that range has an editable column, and no editor is open. It needs a mouse, pen or finger;
          from the keyboard, copy and paste do the same work.
        </p>
      </DocsSection>

      <DocsSection title="Undo and redo">
        <p>
          <Keys>Ctrl/Cmd + Z</Keys> undoes the last step. <Keys>Ctrl/Cmd + Shift + Z</Keys> and{" "}
          <Keys>Ctrl/Cmd + Y</Keys> redo it. An edit, a cut, a paste and a fill are one step each,
          however many cells they change. Sorting, filtering, selection and column changes are not
          recorded.
        </p>
        <p>
          Both change the draft like any other edit. They also
          reach rows that a filter hides now. Afterwards the first visible cell of the step becomes
          active. The grid keeps the last 100 steps, and a new edit after an undo clears the steps
          you could redo.
        </p>
        <p>
          While an editor is open, the shortcuts belong to its input. To offer buttons, call{" "}
          <code>form.undo()</code> and <code>form.redo()</code> from <code>useGridForm</code>; see{" "}
          <Link href="/docs/bulk-edit">Build a bulk-edit table</Link>.
        </p>
      </DocsSection>

      <DocsSection title="When your app changes the data">
        <p>
          Before each step, Gridly compares every cell it would touch with the value it expects. If
          your app changed one of them, or its row or column is gone, nothing is written: the grid
          shows an error and drops that step. Older steps stay available.
        </p>
        <p>
          An edit your app rejected, by not writing it back to <code>data</code>, is skipped.
          Replacing <code>data</code> with equal values keeps the history usable. Object values such
          as <code>Date</code> match only while they are the same object.
        </p>
      </DocsSection>

      <DocsSection title="Start with an empty history">
        <p>
          The history belongs to the form: the one <code>Grid</code> runs itself, or your{" "}
          <code>useGridForm</code>. Change the <code>key</code> of the component that holds it when
          you load another dataset, so that undo cannot reach back into the previous one.
        </p>
        <CodeBlock title="dataset.tsx" code={keyCode} />
        <p>
          The rules for what a paste or a cut may change are in{" "}
          <Link href="/docs/selection-clipboard">Selection &amp; clipboard</Link>.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
