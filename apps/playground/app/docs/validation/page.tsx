import type { Metadata } from "next";
import Link from "next/link";
import { CheckFlow } from "@/components/docs/check-flow";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoSwitch } from "@/components/docs/demo-switch";
import { highlightFiles } from "@/components/docs/demo-tabs";
import { DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";
import { GoodToKnow, HowToUse, Options, TopDemo } from "@/components/docs/frame";
import { GridSketch, type GridSketchProps, type SketchCell } from "@/components/docs/grid-sketch";
import { OrderFlow } from "@/components/docs/order-flow";
import { BeforeAfter, PictureList } from "@/components/docs/picture-list";
import { ActionBar, ServerBox, Stack } from "@/components/docs/sketch-parts";
import {
  AsyncExample,
  CustomEditorExample,
  DefaultsExample,
  PasteExample,
  PrecedenceExample,
  SchemaExample,
  ServerExample,
  ValidateExample,
} from "@/components/demos/validation-examples";
import {
  asyncCode,
  customEditorCode,
  dateEditorCode,
  defaultsCode,
  pasteCode,
  pasteSample,
  precedenceCode,
  schemaCode,
  schemaExcerpt,
  serverCode,
  validateCode,
  validateExcerpt,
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

const pendingCode = `form.isValidating; // true while any check runs
form.pendingCells; // [{ rowId: "r2", columnId: "sku" }]`;

const skuColumns: GridSketchProps["columns"] = [
  { label: "SKU", width: 96 },
  { label: "Name", width: 84 },
];

const skus = (first: SketchCell, second: SketchCell) => (
  <GridSketch
    columns={skuColumns}
    rows={[
      [first, "Green tea"],
      [second, "Black tea"],
    ]}
  />
);

const changedSku = (text: string): SketchCell => ({ text, mark: "changed" });

const pendingSku = (text: string): SketchCell => ({ text, mark: ["pending", "changed"] });

const invalidSku = (text: string): SketchCell => ({ text, mark: ["invalid", "changed"] });

const batchPicture = [
  {
    title: "One call per column",
    caption: "validateAsync runs in forms only. 5,000 pasted cells still make one call.",
    wide: true,
    art: (
      <BeforeAfter
        before={skus(changedSku("TEA-900"), changedSku("TEA-777"))}
        after={<ServerBox lines={["validateAsync", "2 cells, 1 call"]} width={140} />}
      />
    ),
  },
];

const stalePicture = [
  {
    title: "Late answers ignored",
    caption: "A new edit aborts the old call through signal, so pass it to fetch.",
    wide: true,
    art: (
      <div className="flex w-full flex-col gap-4">
        <BeforeAfter
          before={skus(pendingSku("TEA-90"), "TEA-002")}
          after={<ServerBox lines={["call 1", "aborted"]} tone="off" />}
        />
        <BeforeAfter
          before={skus(pendingSku("TEA-900"), "TEA-002")}
          after={<ServerBox lines={["call 2", "its answer counts"]} width={140} />}
        />
      </div>
    ),
  },
];

const pendingPicture = [
  {
    title: "Italic while checking",
    caption: "A cell stays italic until your function answers.",
    wide: true,
    art: skus(pendingSku("TEA-900"), pendingSku("TEA-777")),
  },
];

const failurePictures = [
  {
    title: "A failed call",
    caption: "If it throws, or skips a string or null for any cell, no cell counts as valid.",
    art: (
      <GridSketch
        columns={skuColumns}
        rows={[
          [invalidSku("TEA-900"), "Green tea"],
          [invalidSku("TEA-777"), "Black tea"],
        ]}
        error={["Couldn't check this value"]}
      />
    ),
  },
  {
    title: "Submit waits",
    caption: "It checks failed cells again and waits. Any error blocks it.",
    art: (
      <Stack>
        <ActionBar
          summary="checking"
          width={180}
          buttons={[{ label: "Saving…", primary: true, disabled: true }]}
        />
        {skus(pendingSku("TEA-900"), "TEA-002")}
      </Stack>
    ),
  },
];

const rowRuleCode = `{
  id: "end",
  header: "End",
  editable: true,
  editor: "date",
  validate: (value, row) =>
    String(value) < row.start ? "End must be after start" : null,
}`;


const requiredCode = `{
  id: "name",
  header: "Name",
  editable: true,
  validate: (value) => (value === "" ? "Name is required" : null),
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
                Give a column <code>validate</code>: return a message to reject, or <code>null</code>{" "}
                to accept.
              </>
            ),
            code: <CodeBlock title="columns.tsx" code={requiredCode} />,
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

      <DocsSection title="Validation order" anchors={["precedence", "zod-schema"]}>
        <p>
          The first rule a column has wins. A <code>validate</code> function replaces the default
          check, so test the type yourself. Zod is optional: install it (3.25 or 4) only for{" "}
          <code>schema</code>.
        </p>
        <OrderFlow />
      </DocsSection>

      <DocsSection title="Built-in defaults" anchors={["validate-function", "custom-editors"]}>
        <p>Without a rule, the editor kind decides.</p>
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
      </DocsSection>

      <DocsSection title="Compare two cells">
        <p>
          <code>validate</code> also gets the row, with the new value in it. The rule runs again when
          another cell of the row changes.
        </p>
        <CodeBlock title="columns.tsx" code={rowRuleCode} />
      </DocsSection>

      <DocsSection title="Check on a server" id="check-a-column" anchors={["async-checks", "stale-results"]}>
        <p>
          <code>validateAsync</code> checks the changed cells that pass the other rules, one call per
          column. It runs in forms only. A newer edit aborts the old call, so pass{" "}
          <code>signal</code> to <code>fetch</code>.
        </p>
        <CheckFlow />
        <PictureList items={batchPicture} />
        <PictureList items={stalePicture} />
      </DocsSection>

      <DocsSection title="Pending cells">
        <p>
          A cell stays italic until your function answers. Read <code>form.isValidating</code> or{" "}
          <code>form.pendingCells</code>.
        </p>
        <PictureList items={pendingPicture} />
        <CodeBlock title="pending" code={pendingCode} />
      </DocsSection>

      <DocsSection title="Failures and submit">
        <p>A call that fails never counts a cell as valid, and Submit waits for the checks.</p>
        <PictureList columns={2} items={failurePictures} />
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
          ["editor", "Decides the check when there is no rule.", "Number for a number, else text"],
        ]}
      />

      <GoodToKnow
        items={[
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
                        <code>validate</code>, <code>schema</code> or the editor default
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
            question: "Where do rules over several rows go?",
            answer: (
              <>
                A <code>schema</code> sees one value and <code>validate</code> one row. Check a unique
                code across rows in <code>onSubmit</code>.
              </>
            ),
          },
          {
            question: "Can I use a schema without Zod?",
            answer: (
              <>
                Yes. Gridly does not import Zod. Any object with a Zod-style <code>safeParse</code>{" "}
                works. Add <code>.optional()</code> in Zod to let a number cell be empty.
              </>
            ),
          },
          {
            question: "Do cells with the same value share a server check?",
            answer: "No. Each cell gets its own result. Leaving the page aborts every check.",
          },
          {
            question: "Which class marks a pending cell?",
            answer: (
              <>
                <code>gridly-cell-pending</code>, with <code>aria-busy=&quot;true&quot;</code>.
              </>
            ),
          },
        ]}
      />
    </DocsPage>
  );
}
