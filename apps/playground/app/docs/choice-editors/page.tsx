import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection, Keys } from "@/components/docs/docs-page";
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
    options: ["open", { value: "in-progress", label: "In progress" }, "done"],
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
  // Empty is a valid choice by default. Make one required yourself.
  validate: (value) => (value === "" ? "Choose a status" : null),
}`;

export default function ChoiceEditorsDocsPage() {
  return (
    <DocsPage
      title="Select and checkbox editors"
      lead="Pick a value from a list, or tick a box, without writing an editor. Both go through the same checks, undo, paste and fill as the text and number editors."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Double-click a cell in the Status column, or select it and press <Keys>F2</Keys>, to open
          its list. To tick or untick a checkbox, select a cell in the last column, Done, and press{" "}
          <Keys>Space</Keys>.
        </DemoCaption>
        <ChoiceEditorsDemo />
      </DocsSection>

      <DocsSection title="Columns">
        <p>
          Set <code>editor</code> to <code>&quot;select&quot;</code> with <code>options</code>, or
          to <code>&quot;checkbox&quot;</code>. Like every editor, the column must be{" "}
          <code>editable</code>.
        </p>
        <CodeBlock title="columns.tsx" code={taskColumnsCode} />
        <p>
          A select cell holds the option&apos;s <code>value</code>; the cell shows its label.
          Sorting, filtering and copying use the value. A checkbox cell holds a boolean and shows a
          box. A custom <code>cell</code> renderer or <code>renderEditor</code> still wins.
        </p>
      </DocsSection>

      <DocsSection title="Keys">
        <ul>
          <li>
            <Keys>Space</Keys> ticks or unticks the selected checkbox cell at once, without opening
            an editor. It is one undo step. Only checkbox columns do this: on a select cell{" "}
            <Keys>Space</Keys> does nothing, and on a text cell it types a space, like any other
            character.
          </li>
          <li>
            <Keys>F2</Keys> or a double-click opens the editor. In a select, the arrow keys move
            through the options and <Keys>Enter</Keys> saves; choosing with the mouse saves at once.
            In a checkbox, <Keys>Space</Keys> toggles and <Keys>Enter</Keys> saves.
          </li>
          <li>
            <Keys>Escape</Keys> closes the editor without saving. Leaving it with <Keys>Tab</Keys>{" "}
            or a click saves a change.
          </li>
        </ul>
      </DocsSection>

      <DocsSection title="Validation">
        <p>
          A select accepts one of its options, or an empty cell, which means no choice. A checkbox
          accepts a boolean. As with other editors, <code>validate</code> and <code>schema</code>{" "}
          come first.
        </p>
        <CodeBlock title="required-select.tsx" code={validateCode} />
      </DocsSection>

      <DocsSection title="Paste, cut and fill">
        <ul>
          <li>
            Copy writes the value: <code>in-progress</code>, <code>true</code>.
          </li>
          <li>
            Paste reads a select&apos;s text as a value or a label, ignoring case, so{" "}
            <code>In progress</code> works. A checkbox reads <code>true</code>, <code>yes</code>,{" "}
            <code>1</code> and <code>checked</code> as ticked, and <code>false</code>,{" "}
            <code>no</code>, <code>0</code>, <code>unchecked</code> or nothing as not ticked.
          </li>
          <li>
            Text that is not a choice is pasted anyway and marked as an error, as everywhere in
            Gridly. Cut clears a select and unticks a checkbox. Fill copies values as they are.
          </li>
          <li>CSV import converts the same way.</li>
        </ul>
        <p>
          See <Link href="/docs/editing">Editing &amp; validation</Link> for the rules these share.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
