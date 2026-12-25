import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { Details } from "@/components/docs/details";
import { DemoCaption, DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";
import { Keys } from "@/components/keys";
import { GridSketch, type GridSketchProps } from "@/components/docs/grid-sketch";
import { BeforeAfter, PictureList } from "@/components/docs/picture-list";
import { Chevron, SelectList } from "@/components/docs/sketch-parts";
import { ChoiceEditorsDemo } from "@/components/demos/choice-editors-demo";

export const metadata: Metadata = {
  title: "Select and checkbox editors",
  description: "Gridly's built-in select and checkbox editors, their keys, validation and paste.",
};

const taskColumnsCode = `const columns: GridColumnDef<Task>[] = [
  { id: "title", header: "Task", editable: true },
  {
    id: "status",
    header: "Status",
    editable: true,
    editor: "select",
    // A string is its own label; { value, label } shows another text.
    options: [
      "open",
      { value: "in-progress", label: "In progress" },
      "done",
    ],
  },
  {
    id: "priority",
    header: "Priority",
    editable: true,
    editor: "select",
    // Numbers are values too: the cell holds 1, 2 or 3, never the label.
    options: [
      { value: 1, label: "High" },
      { value: 2, label: "Medium" },
      { value: 3, label: "Low" },
    ],
  },
  { id: "done", header: "Done", editable: true, editor: "checkbox" },
];`;

const validateCode = `{
  id: "status",
  editable: true,
  editor: "select",
  options: ["open", "done"],
  // Rejecting "" makes a choice required and removes "No selection" from the list.
  validate: (value) => (value === "" ? "Choose a status" : null),
}`;

const taskStatus: GridSketchProps["columns"] = [
  { label: "Task", width: 72 },
  { label: "Status", width: 104 },
];
const doneColumns: GridSketchProps["columns"] = [
  { label: "Task", width: 60 },
  { label: "Done", width: 52 },
];

const doneSketch = (checked: boolean) => (
  <GridSketch
    columns={doneColumns}
    rows={[
      ["Plan", { checked: true }],
      ["Ship", { checked, mark: checked ? ["active", "changed"] : "active" }],
    ]}
  />
);

const cellPictures = [
  {
    title: "Select",
    caption: "The cell shows the label. Sorting and filtering use the value.",
    art: (
      <GridSketch
        columns={taskStatus}
        rows={[
          ["Plan", "Done"],
          ["Ship", { text: "Open", mark: "active" }],
        ]}
        overlay={{
          height: 170,
          draw: (cell) => (
            <>
              <Chevron box={cell(1, 1)} />
              <SelectList
                box={cell(1, 1)}
                options={["No selection", "Open", "In progress", "Done"]}
                current={2}
              />
            </>
          ),
        }}
      />
    ),
  },
  {
    title: "Checkbox",
    caption: "The cell holds true or false.",
    art: (
      <GridSketch
        columns={doneColumns}
        rows={[
          ["Plan", { checked: true }],
          ["Ship", { checked: false }],
          ["Test", { checked: true }],
        ]}
      />
    ),
  },
];

const keyPictures = [
  {
    title: "Space ticks",
    caption: "It toggles a checkbox cell at once, as one undo step.",
    art: <BeforeAfter before={doneSketch(false)} after={doneSketch(true)} />,
  },
  {
    title: "Choose in a list",
    caption: (
      <>
        <Keys>F2</Keys> or a double-click opens it. Click, or use the arrows and <Keys>Enter</Keys>.
      </>
    ),
    art: (
      <GridSketch
        columns={taskStatus}
        rows={[
          ["Plan", "Done"],
          ["Ship", { text: "Open", mark: "active" }],
        ]}
        overlay={{
          height: 170,
          draw: (cell) => (
            <>
              <Chevron box={cell(1, 1)} />
              <SelectList
                box={cell(1, 1)}
                options={["No selection", "Open", "In progress", "Done"]}
                current={2}
              />
            </>
          ),
        }}
        pointer={[4, 1, 0.75, 0.3]}
      />
    ),
  },
];

const pastePictures = [
  {
    title: "Pasted text becomes values",
    caption: "Labels and yes or no work, in any case. Anything else becomes an error.",
    wide: true,
    art: (
      <BeforeAfter
        before={
          <GridSketch
            columns={[
              { label: "A", width: 104 },
              { label: "B", width: 52 },
            ]}
            rows={[
              ["in progress", "YES"],
              ["Done", "0"],
              ["later", "y"],
            ]}
          />
        }
        after={
          <GridSketch
            columns={[
              { label: "Status", width: 104 },
              { label: "Done", width: 52 },
            ]}
            rows={[
              [
                { text: "In progress", mark: "changed" },
                { checked: true, mark: "changed" },
              ],
              [
                { text: "Done", mark: "changed" },
                { checked: false, mark: "changed" },
              ],
              [
                { text: "later", mark: ["invalid", "changed"] },
                { checked: true, mark: "changed" },
              ],
            ]}
          />
        }
      />
    ),
  },
];

export default function ChoiceEditorsDocsPage() {
  return (
    <DocsPage
      title="Select and checkbox editors"
      lead="Pick from a list or tick a box, with no editor to write."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Double-click a Status cell for its list. Select a Done cell and press <Keys>Space</Keys>{" "}
          to tick it.
        </DemoCaption>
        <ChoiceEditorsDemo />
      </DocsSection>

      <DocsSection title="Columns">
        <p>
          Set <code>editor</code> to <code>&quot;select&quot;</code> with <code>options</code>, or
          to <code>&quot;checkbox&quot;</code>, on an <code>editable</code> column. All the{" "}
          <Link href="/docs/cell-types">cell types</Link> are side by side on one page.
        </p>
        <PictureList columns={2} items={cellPictures} />
        <CodeBlock title="columns.tsx" code={taskColumnsCode} />
        <p>
          A custom <code>cell</code> or <code>renderEditor</code> still wins.
        </p>
      </DocsSection>

      <DocsSection title="Keys">
        <PictureList columns={2} items={keyPictures} />
        <Details summary="All keys">
          <DocsTable
            head={["Key or action", "Result"]}
            rows={[
              [
                <>
                  <Keys>Space</Keys> on a checkbox cell
                </>,
                "Ticks or unticks at once, as one undo step. On a select cell it does nothing; on a text cell it types a space.",
              ],
              [
                <>
                  <Keys>F2</Keys> or double-click
                </>,
                "Opens the editor.",
              ],
              ["In a select", "Arrow keys move through the options. A mouse choice saves at once."],
              [
                <>
                  <Keys>Space</Keys> in a checkbox editor
                </>,
                "Toggles the box.",
              ],
              [<Keys key="enter">Enter</Keys>, "Saves."],
              [<Keys key="escape">Escape</Keys>, "Closes without saving."],
              [
                <>
                  <Keys>Tab</Keys> or a click elsewhere
                </>,
                "Saves a change.",
              ],
            ]}
          />
        </Details>
      </DocsSection>

      <DocsSection title="Validation">
        <p>
          A select accepts an option or an empty cell (no choice), a checkbox a boolean.{" "}
          <code>validate</code> and <code>schema</code>{" "}
          <Link href="/docs/editing#validation-order">come first</Link>.
        </p>
        <CodeBlock title="required-select.tsx" code={validateCode} />
        <p>
          While empty is allowed, the list starts with <code>No selection</code>. To word it
          yourself, add an option with an empty value, such as{" "}
          <code>{`{ value: "", label: "Unassigned" }`}</code>.
        </p>
      </DocsSection>

      <DocsSection title="Paste, cut and fill">
        <PictureList items={pastePictures} />
        <p>
          Cut clears a select and unticks a checkbox. Copy writes values, such as{" "}
          <code>in-progress</code> or <code>true</code>. Fill copies values as they are. See{" "}
          <Link href="/docs/selection-clipboard">Selection &amp; clipboard</Link>.
        </p>
        <Details summary="Every accepted spelling">
          <p className="mb-2">Paste and CSV import ignore case and surrounding spaces.</p>
          <DocsTable
            head={["Pasted text", "Becomes"]}
            rows={[
              [
                "A value or a label",
                <>
                  That select option, so <code>In progress</code> works.
                </>,
              ],
              [<code key="yes">true, yes, y, 1, checked</code>, "A ticked checkbox."],
              [
                <>
                  <code>false, no, n, 0, unchecked</code> or nothing
                </>,
                "An unticked checkbox.",
              ],
              ["Anything else", "Pasted anyway and marked as an error."],
            ]}
          />
        </Details>
      </DocsSection>
    </DocsPage>
  );
}
