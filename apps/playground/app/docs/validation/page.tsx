import type { Metadata } from "next";
import Link from "next/link";
import { CheckFlow } from "@/components/docs/check-flow";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoSwitch } from "@/components/docs/demo-switch";
import { highlightFiles } from "@/components/docs/demo-tabs";
import { DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";
import { GoodToKnow, HowToUse, Options, TopDemo } from "@/components/docs/frame";
import { OrderFlow } from "@/components/docs/order-flow";
import {
  AsyncExample,
  CustomEditorExample,
  DefaultsExample,
  PasteExample,
  PrecedenceExample,
  RequiredExample,
  SchemaExample,
  ServerExample,
  UniqueExample,
  ValidateExample,
  ValidateRowsExample,
} from "@/components/demos/validation-examples";
import {
  asyncCode,
  customEditorCode,
  dateEditorCode,
  defaultsCode,
  pasteCode,
  pasteSample,
  precedenceCode,
  requiredCode,
  schemaCode,
  schemaExcerpt,
  serverCode,
  uniqueCode,
  validateCode,
  validateExcerpt,
  validateRowsCode,
} from "@/components/demos/validation-code";

export const metadata: Metadata = {
  title: "Validation",
  description:
    "Check values with validate, Zod or a server call, see what paste does, and find every rule in one place.",
};

const columnsFile = (code: string) => highlightFiles([{ title: "columns.tsx", code }]);

/** The part that matters first, with every column one click away. */
const excerptFiles = (excerpt: string, code: string) =>
  highlightFiles([
    { title: "grid.tsx", code: excerpt },
    { title: "all-columns.tsx", code },
  ]);

const rowRuleCode = `{
  id: "end",
  header: "End",
  editable: true,
  editor: "date",
  validate: (value, row) =>
    String(value) < row.start ? "End must be after start" : null,
}`;


const checkSharesCode = `validateRows: (rows) => {
  const total = rows.reduce(
    (sum, row) => sum + (Number.isFinite(row.share) ? row.share : 0),
    0,
  );
  if (total <= 100) return [];
  return rows.map((row) => ({
    rowId: row.id,
    columnId: "share",
    message: "The shares add up to more than 100%",
  }));
}`;

const star = (
  <>
    The header shows <strong className="text-destructive">*</strong>
  </>
);

const firstRulesCode = `{ id: "name", header: "Name", editable: true, required: true },
{
  id: "code",
  header: "Code",
  editable: true,
  validate: (value) => (String(value).length === 4 ? null : "Use 4 characters"),
}`;

export default function ValidationDocsPage() {
  return (
    <DocsPage
      title="Validation"
      lead="Check values with a function or a Zod schema. Invalid values stay, and block Save."
    >
      <TopDemo hint="Choose a rule, then try the line above the grid.">
        <DemoSwitch
          label="Rule"
          examples={[
            { name: "Required", demo: <RequiredExample files={columnsFile(requiredCode)} /> },
            {
              name: "validate",
              demo: <ValidateExample files={excerptFiles(validateExcerpt, validateCode)} />,
            },
            {
              name: "Zod schema",
              demo: <SchemaExample files={excerptFiles(schemaExcerpt, schemaCode)} />,
            },
            { name: "Built-in", demo: <DefaultsExample files={columnsFile(defaultsCode)} /> },
            {
              name: "Which wins",
              demo: <PrecedenceExample files={columnsFile(precedenceCode)} />,
            },
            { name: "Unique", demo: <UniqueExample files={columnsFile(uniqueCode)} /> },
            {
              name: "All rows",
              demo: (
                <ValidateRowsExample
                  files={highlightFiles([{ title: "shares-grid.tsx", code: validateRowsCode }])}
                />
              ),
            },
            {
              name: "Custom editor",
              demo: (
                <CustomEditorExample
                  files={highlightFiles([
                    { title: "grid.tsx", code: customEditorCode },
                    { title: "date-editor.tsx", code: dateEditorCode },
                  ])}
                />
              ),
            },
            {
              name: "Paste",
              demo: (
                <PasteExample
                  files={columnsFile(pasteCode)}
                  sample={<CodeBlock title="Rows to paste (tab-separated)" code={pasteSample} />}
                />
              ),
            },
            { name: "Server check", demo: <AsyncExample files={columnsFile(asyncCode)} /> },
            {
              name: "Save errors",
              demo: (
                <ServerExample
                  files={highlightFiles([{ title: "prices-grid.tsx", code: serverCode }])}
                />
              ),
            },
          ]}
        />
      </TopDemo>

      <HowToUse
        steps={[
          {
            text: (
              <>
                Set <code>required</code> on a column that must be filled in. For other rules, give
                it <code>validate</code>: return a message to reject, or <code>null</code> to accept.
              </>
            ),
            code: <CodeBlock title="columns.tsx" code={firstRulesCode} />,
          },
          {
            text: (
              <>
                Pass <code>onSubmit</code>. Errors show in the grid and it is not called while one is
                left. <Link href="/docs/forms">Forms and errors</Link>
              </>
            ),
          },
        ]}
      />

      <DocsSection title="Required columns" anchors={["required"]}>
        <p>
          The header of a column that must be filled in has a red <strong>*</strong>. You rarely set
          it up: Gridly asks your rules about an empty cell.
        </p>
        <DocsTable
          head={["Column", "Empty cell"]}
          rows={[
            [<code key="a">required: true</code>, <>An error. {star}</>],
            ["A rule that refuses an empty cell", <>An error, with your message. {star}</>],
            ["A number without a rule", <>An error. {star}</>],
            [<code key="b">required: false</code>, "Always fine, also for a number."],
            ["Anything else", "Fine."],
          ]}
        />
      </DocsSection>

      <DocsSection title="Validation order" anchors={["precedence", "zod-schema", "validate-function", "custom-editors"]}>
        <p>
          The first rule a column has wins. A <code>validate</code> function replaces the default
          check, so test the type yourself. Zod is optional: install it (3.25 or 4) only for{" "}
          <code>schema</code>.
        </p>
        <OrderFlow />
      </DocsSection>

      <DocsSection title="Compare two cells">
        <p>
          <code>validate</code> also gets the row, with the new value in it. The rule runs again when
          another cell of the row changes.
        </p>
        <CodeBlock title="columns.tsx" code={rowRuleCode} />
      </DocsSection>

      <DocsSection title="Unique values" anchors={["unique"]}>
        <p>
          Choose <strong>Unique</strong> above to try it. <code>unique</code> marks every cell of a repeated value, once one of its rows was edited
          or added. Empty cells do not count.
        </p>
        <DocsTable
          head={["Setting", "No two rows with"]}
          rows={[
            [<code key="a">unique: true</code>, "this value"],
            [
              <code key="b">{'unique: { within: ["order"] }'}</code>,
              "this value in the same order",
            ],
            [<code key="c">{'unique: { message: "Taken" }'}</code>, "this value, with your own text"],
          ]}
        />
      </DocsSection>

      <DocsSection title="Rules over all rows">
        <p>
          <code>validateRows</code> gets the draft rows and returns{" "}
          <code>{"{ rowId, columnId, message }"}</code> for each wrong cell. It reads every row after
          each change, so keep it fast on large tables. The draft can hold values that are not valid
          yet, such as text in a number cell. Try it under <strong>All rows</strong> above.
        </p>
        <CodeBlock title="shares.ts" code={checkSharesCode} />
      </DocsSection>

      <DocsSection
        title="Check on a server"
        id="check-a-column"
        anchors={["async-checks", "stale-results", "pending-cells", "failures-and-submit"]}
      >
        <p>
          <code>validateAsync</code> checks the changed cells that pass the other rules, one call per
          column. It runs in forms only. A cell stays italic until you answer, and Save waits. A call
          that fails never counts a cell as valid.
        </p>
        <CheckFlow />
        <p>
          A newer edit aborts the old call, so pass <code>signal</code> to <code>fetch</code>.
        </p>
      </DocsSection>

      <Options
        head="Column field"
        rows={[
          [
            "validate",
            "(value, row) => a message, or null. Wins over schema.",
            "None",
          ],
          ["schema", "A Zod schema, or anything with a safeParse like it.", "None"],
          ["validateAsync", "(cells, { signal }) => one message or null per cell.", "None"],
          [
            "required",
            "true: an empty cell is an error. false: it is always fine.",
            "Found out from the rules",
          ],
          ["unique", "true, or { within, message }.", "Off"],
          ["editor", "Decides the check when there is no rule.", "Number for a number, else text"],
        ]}
      />

      <GoodToKnow
        items={[
          {
            question: "What is checked without a rule?",
            id: "built-in-defaults",
            answer: (
              <DocsTable
                head={["Editor", "Accepts"]}
                rows={[
                  ["Text", "Any string."],
                  [
                    "Number",
                    <>
                      Numbers only. An empty cell is <code>undefined</code>, which is rejected.
                    </>,
                  ],
                  ["Select", "One of its options, or empty."],
                  ["Checkbox", "A boolean."],
                ]}
              />
            ),
          },
          {
            question: "Why does a column with a rule have no *?",
            answer: (
              <>
                Its rule reads other cells of the row, so Gridly cannot tell in advance. Set{" "}
                <code>required: true</code> if an empty cell is always an error.
              </>
            ),
          },
          {
            question: "Can I hide or translate the *?",
            answer: (
              <>
                Hide it with CSS: <code>{".gridly-header-required { display: none }"}</code>. Its
                tooltip and the error are <code>labels.cells.required</code>.
              </>
            ),
          },
          {
            question: "Can my code tell that a check is running?",
            answer: (
              <>
                Read <code>form.isValidating</code> or <code>form.pendingCells</code>. A pending cell
                has the class <code>gridly-cell-pending</code> and{" "}
                <code>aria-busy=&quot;true&quot;</code>.
              </>
            ),
          },
          {
            question: "What happens when a check fails?",
            answer:
              "If your function throws, or skips an answer for a cell, the cells say “Couldn't check this value”. Save checks them again.",
          },
          {
            question: "Do paste, cut and fill check values?",
            id: "paste-cut-and-fill",
            answer: (
              <>
                Yes, the same way. They write invalid values and mark them. Read-only cells are
                skipped. <Link href="/docs/selection-clipboard#copy-cut-and-paste">Copy, cut and paste</Link>
              </>
            ),
          },
          {
            question: "Where does each error come from?",
            id: "error-sources-and-limits",
            answer: (
              <>
                <p>
                  Each entry of <code>form.errors</code> has a <code>source</code>.
                </p>
                <DocsTable
                  head={["Source", "Comes from"]}
                  rows={[
                    [
                      <code key="validation">validation</code>,
                      <>
                        <code>validate</code>, <code>schema</code>, the editor default,{" "}
                        <code>unique</code> or <code>validateRows</code>
                      </>,
                    ],
                    [<code key="async">async</code>, <code key="from">validateAsync</code>],
                    [
                      <code key="server">server</code>,
                      <>
                        Cells returned by <code>onSubmit</code>
                      </>,
                    ],
                  ]}
                />
              </>
            ),
          },
          {
            question: "How does the server reject a saved value?",
            id: "server-errors",
            answer: (
              <>
                Return <code>{"{ errors: [{ rowId, columnId, message }] }"}</code> from{" "}
                <code>onSubmit</code>. The cells stay errors until they change.
              </>
            ),
          },
          {
            question: "Do duplicates already in my data block Save?",
            answer: (
              <>
                With <code>unique</code>, no: not until one of those rows is edited.{" "}
                <code>validateRows</code> runs once something changed, and every cell it returns
                blocks. Use its <code>changedRowIds</code> to skip rows nobody touched.
              </>
            ),
          },
          {
            question: "Is every row compared with server data?",
            answer: (
              <>
                No, only the loaded ones. Ask the server with <code>validateAsync</code>.
              </>
            ),
          },
          {
            question: "Can I use a schema without Zod?",
            answer: (
              <>
                Yes. Gridly does not import Zod. Any object with a Zod-style <code>safeParse</code>{" "}
                works. Set <code>required: false</code> to let a number cell be empty.
              </>
            ),
          },
          {
            question: "Do cells with the same value share a server check?",
            answer: "No. Each cell gets its own result. Leaving the page aborts every check.",
          },
        ]}
      />
    </DocsPage>
  );
}
