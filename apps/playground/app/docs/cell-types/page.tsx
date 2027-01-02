import type { Metadata } from "next";
import { type ReactNode } from "react";
import Link from "next/link";
import { CellTypesDemo } from "@/components/demos/cell-types-demo";
import { CellTypesExplorer } from "@/components/demos/cell-types-explorer";
import { ChoiceEditorsDemo } from "@/components/demos/choice-editors-demo";
import { cellTypesCode, choiceCode } from "@/components/demos/demo-code";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoSwitch } from "@/components/docs/demo-switch";
import { DemoTabs } from "@/components/docs/demo-tabs";
import { DocsPage, DocsSection, StackLabel } from "@/components/docs/docs-page";
import { GoodToKnow } from "@/components/docs/frame";
import { Keys } from "@/components/keys";
import { GITHUB_REPO_URL } from "@/lib/github";

export const metadata: Metadata = {
  title: "Cell types",
  description:
    "The 16 cell types built into Gridly: pick one, change its settings and see what a paste reads.",
};

const requestUrl = `${GITHUB_REPO_URL}/issues/new?template=cell_type_request.yml`;

const compareHead = ["Type", "Stores", "Edit with", "Paste", "Cut leaves", "CSV import"];

const typing = (
  <>
    Typing, <Keys>F2</Keys> or double-click
  </>
);

const compareRows: ReactNode[][] = [
  ["Text", "string", typing, "The text as it is", "Empty text", "The text as it is"],
  [
    "Number",
    "number",
    typing,
    "Converted to a number",
    "Empty text, an error",
    "Converted; bad text is listed in errors",
  ],
  [
    "Select",
    "Option value",
    <>
      <Keys>F2</Keys> or double-click, then choose
    </>,
    "Value or label to value",
    "Empty text (no choice)",
    "Value or label to value",
  ],
  [
    "Checkbox",
    "boolean",
    <>
      <Keys>Space</Keys> toggles
    </>,
    "Yes or no words to boolean",
    <code key="false">false</code>,
    "Converted; bad text is listed in errors",
  ],
  [
    "Long text",
    "string",
    <>
      Typing. <Keys>Alt + Enter</Keys> starts a new line
    </>,
    "The text as it is",
    "Empty text",
    "The text as it is",
  ],
  [
    "Date, date and time",
    "string",
    "The browser's date field",
    "Many ways to write a date",
    "Empty text",
    "As a paste; bad text is listed in errors",
  ],
  [
    "Currency, percent",
    "number",
    typing,
    "With symbol and separators",
    "Empty text, an error",
    "As a paste; bad text is listed in errors",
  ],
  [
    "Multi-select",
    "Array of option values",
    "A list with a box per option",
    "Values or labels to values",
    "An empty array",
    "As a paste",
  ],
  [
    "Link, email",
    "string",
    <>
      Typing. <Keys>Ctrl/Cmd + Enter</Keys> opens the address
    </>,
    "The text, then checked",
    "Empty text",
    "The text, then checked",
  ],
  ["Time", "string, HH:mm", "The browser's time field", "Many ways to write a time", "Empty text", "As a paste; bad text is listed in errors"],
  ["Phone", "string", typing, "Read by the country, then checked", "Empty text", "As a paste; bad text is listed in errors"],
  ["Duration", "number of seconds", typing, "Such as 1:30 or 90m", "Empty text", "As a paste; bad text is listed in errors"],
  ["Rating", "whole number", <>Stars, arrows or digits</>, "4, 4/5 or stars", "Empty text", "As a paste; bad text is listed in errors"],
  ["Person", "ID, or array of IDs", "A list of people", "Name, email or ID", "Empty text or array", "As a paste; bad text is listed in errors"],
  ["File", "array of files", "Pick, drop or type an address", "Web addresses", "An empty array", "As a paste; bad text is listed in errors"],
];

const uploadCode = `{
  id: "files",
  header: "Files",
  editable: true,
  editor: {
    type: "file",
    accept: "image/*,.pdf",
    maxSize: 5_000_000, // bytes
    upload: async (file) => {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/files", { method: "POST", body });
      return { url: (await response.json()).url };
    },
  },
}`;

const validateCode = `{
  id: "status",
  editable: true,
  editor: "select",
  options: ["open", "done"],
  // An empty cell is an error, and the list loses "No selection".
  required: true,
}`;

export default function CellTypesDocsPage() {
  return (
    <DocsPage title="Cell types" lead="16 types built in. Pick one, change its settings, and copy the column.">
      <CellTypesExplorer />

      <DocsSection title="Several types in one table">
        <p>Select a cell and edit it, or copy a block and paste it. Scroll right for more types.</p>
        <DemoSwitch
          label="Example"
          examples={[
            {
              name: "All types",
              demo: (
                <DemoTabs label="All types" title="all-types.tsx" code={cellTypesCode}>
                  <CellTypesDemo />
                </DemoTabs>
              ),
            },
            {
              name: "Select and checkbox",
              demo: (
                <DemoTabs label="Select and checkbox" title="tasks.tsx" code={choiceCode}>
                  <ChoiceEditorsDemo />
                </DemoTabs>
              ),
            },
          ]}
        />
      </DocsSection>

      <GoodToKnow
        items={[
          {
            question: "What if the type I need is not here?",
            id: "need-another-cell-type",
            answer: (
              <p>
                <Link href="/docs/custom-cells">Build your own with renderEditor</Link>, or{" "}
                <a href={requestUrl} target="_blank" rel="noreferrer">
                  request a cell type (opens in a new tab)
                </a>
                .
              </p>
            ),
          },
          {
            question: "What if a column has no editor?",
            answer:
              "A cell that holds a number is a number cell and any other is a text cell. In a form the original value decides. The other types are never guessed, and CSV import leaves such a column as text, so set the editor when cells can be empty.",
          },
          {
            question: "How does each type edit, cut and import?",
            id: "compare",
            answer: (
              <div className="table-scroll table-stack">
                <table>
                  <thead>
                    <tr>
                      {compareHead.map((head) => (
                        <th key={head}>{head}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {compareRows.map((cells, row) => (
                      <tr key={row}>
                        {cells.map((cell, index) => (
                          <td key={index}>
                            {index > 0 ? <StackLabel>{compareHead[index]}</StackLabel> : null}
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ),
          },
          {
            question: "Which keys work on select and checkbox cells?",
            id: "keys",
            answer: (
              <ul className="list-disc pl-5">
                <li>
                  <Keys>Space</Keys> ticks or unticks a checkbox at once, as one undo step. On a
                  select cell it does nothing.
                </li>
                <li>
                  <Keys>F2</Keys> or a double-click opens the editor. In a select, arrows move and a
                  mouse choice saves at once.
                </li>
                <li>
                  <Keys>Enter</Keys> saves and goes down, <Keys>Tab</Keys> saves and goes right,{" "}
                  <Keys>Escape</Keys> closes without saving. A click elsewhere saves a change.
                </li>
              </ul>
            ),
          },
          {
            question: "Which pasted words tick a checkbox?",
            id: "paste-cut-and-fill",
            answer: (
              <>
                <code>true, yes, y, 1, checked</code> tick it.{" "}
                <code>false, no, n, 0, unchecked</code> and empty text untick it. Case and spaces are
                ignored. A select takes a value or a label. Anything else is pasted and marked as an
                error. Copy writes values, and fill copies them as they are.
              </>
            ),
          },
          {
            question: "How do I make a choice required?",
            id: "validation",
            answer: (
              <>
                Set <code>required: true</code>. It also removes <code>No selection</code> from the
                list. To word that entry yourself, add an option{" "}
                <code>{`{ value: "", label: "Unassigned" }`}</code>.
                <CodeBlock title="required-select.tsx" code={validateCode} />
              </>
            ),
          },
          {
            question: "How do I upload files?",
            id: "upload-files",
            answer: (
              <>
                Pass <code>upload</code>: Gridly calls it for each file and keeps the address it
                returns. Without it, addresses are typed in. Click a file to preview it.
                <CodeBlock title="files.tsx" code={uploadCode} />
              </>
            ),
          },
          {
            question: "What does 45 mean in a percent column?",
            answer:
              "Typed into the editor it means 45%. Pasted without a sign it is the number 45, so 4500%.",
          },
        ]}
      />
    </DocsPage>
  );
}
