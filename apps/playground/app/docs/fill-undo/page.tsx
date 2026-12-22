import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection, DocsTable, Keys } from "@/components/docs/docs-page";
import { Details } from "@/components/docs/details";
import { FillTour } from "@/components/docs/fill-tour";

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
        <DemoCaption>Start from the selected Team cell.</DemoCaption>
        <FillTour />
      </DocsSection>

      <DocsSection title="Drag to fill">
        <p>
          A selection has a handle in its bottom-right corner. Drag it up, down, left or right. The
          grid scrolls at its edge.
        </p>
        <DocsTable
          head={["Case", "What happens"]}
          rows={[
            ["One cell selected", "It is copied."],
            ["Several cells", "They repeat as a pattern. Numbers do not count up."],
            [
              "Read-only columns, filtered-out rows",
              "Left alone.",
            ],
            ["Invalid values", "Written and marked with their reason."],
            ["Release", "One change to the draft and one undo step."],
            [<Keys key="escape">Escape</Keys>, "Cancels the drag."],
          ]}
        />
        <p>The handle needs a mouse, pen or finger. From the keyboard, copy and paste instead.</p>
        <Details summary="When there is no handle">
          It shows only when one range is selected, it has an editable column, and no editor is
          open.
        </Details>
      </DocsSection>

      <DocsSection title="Undo and redo">
        <DocsTable
          head={["Keys", "Result"]}
          rows={[
            [<Keys key="undo">Ctrl/Cmd + Z</Keys>, "Undoes the last step."],
            [
              <>
                <Keys>Ctrl/Cmd + Shift + Z</Keys> or <Keys>Ctrl/Cmd + Y</Keys>
              </>,
              "Redoes it.",
            ],
          ]}
        />
        <p>
          An edit, cut, paste or fill is one step. Sorting, filtering, selection and column changes
          are not recorded.
        </p>
        <p>
          Steps also reach filtered-out rows; the first visible changed cell becomes active. The
          last 100 steps are kept, and a new edit clears the redo steps.
        </p>
        <p>
          An open editor keeps these keys for its input. For buttons, use <code>form.undo()</code>{" "}
          and <code>form.redo()</code>; see{" "}
          <Link href="/docs/bulk-edit#undo-and-redo-buttons">Undo and redo buttons</Link>.
        </p>
      </DocsSection>

      <DocsSection title="When your app changes the data">
        <p>
          Before each step, Gridly checks every cell it would touch. If your app changed one, or its
          row or column is gone, nothing is written.
        </p>
        <p>The grid shows an error and drops that step. Older steps stay available.</p>
        <Details summary="Rejected edits and equal values">
          An edit your app did not write back to <code>data</code> is skipped. Replacing{" "}
          <code>data</code> with equal values keeps the history. Objects such as <code>Date</code>{" "}
          match only while they are the same object.
        </Details>
      </DocsSection>

      <DocsSection title="Start with an empty history">
        <p>
          The history belongs to the form, <code>Grid</code>&apos;s own or your <code>useGridForm</code>. Change the <code>key</code> of the component that holds
          it when you load another dataset, so undo cannot reach the previous one.
        </p>
        <CodeBlock title="dataset.tsx" code={keyCode} />
        <p>
          What a paste or cut may change is in{" "}
          <Link href="/docs/selection-clipboard">Selection &amp; clipboard</Link>.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
