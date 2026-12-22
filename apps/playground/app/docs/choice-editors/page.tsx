import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection, DocsTable, Keys } from "@/components/docs/docs-page";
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
          to <code>&quot;checkbox&quot;</code>. The column must be <code>editable</code>.
        </p>
        <CodeBlock title="columns.tsx" code={taskColumnsCode} />
        <p>
          A select cell holds the option&apos;s <code>value</code> and shows its label; sorting,
          filtering and copying use the value. A checkbox holds a boolean. A custom{" "}
          <code>cell</code> or <code>renderEditor</code> still wins.
        </p>
      </DocsSection>

      <DocsSection title="Keys">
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
        <p>Paste and CSV import read text like this, ignoring case and surrounding spaces:</p>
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
        <p>
          Copy writes values, such as <code>in-progress</code> or <code>true</code>. Cut clears a
          select and unticks a checkbox. Fill copies values as they are. See{" "}
          <Link href="/docs/selection-clipboard">Selection &amp; clipboard</Link>.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
