import type { Metadata } from "next";
import Link from "next/link";
import { Details } from "@/components/docs/details";
import { DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";
import { Keys } from "@/components/keys";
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
  customEditorExcerpt,
  defaultsCode,
  pasteCode,
  pasteSample,
  precedenceCode,
  schemaCode,
  schemaExcerpt,
  serverCode,
  serverExcerpt,
  validateCode,
  validateExcerpt,
} from "@/components/demos/validation-code";
import { CodeBlock } from "@/components/docs/code-block";

export const metadata: Metadata = {
  title: "Validation examples",
  description:
    "Live examples of every Gridly validation rule: editor defaults, validate, Zod schema, custom editors, paste, async checks and server errors.",
};

/** The code under an example: all of it, or the part that matters with the rest one click away. */
function SampleCode({
  code,
  excerpt,
  title = "columns.tsx",
}: {
  code: string;
  excerpt?: string;
  title?: string;
}) {
  if (excerpt === undefined) return <CodeBlock title={title} code={code} />;
  return (
    <div className="min-w-0">
      <CodeBlock title={title} code={excerpt} />
      <Details summary="Full sample" className="max-w-none min-w-0">
        <CodeBlock title={`${title}, full`} code={code} />
      </Details>
    </div>
  );
}

export default function ValidationDocsPage() {
  return (
    <DocsPage
      title="Validation examples"
      lead="One live grid per rule, with its code. Invalid values stay as errors."
    >
      <DocsSection title="Built-in defaults">
        <p>
          Without a rule, the editor kind decides. Without <code>editor</code>, the kind comes from
          the cell&apos;s original value.
        </p>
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
        <p>
          For what <Keys>Enter</Keys> and leaving the cell do, see{" "}
          <Link href="/docs/editing#commit-and-cancel">Commit and cancel</Link>.
        </p>
        <DefaultsExample code={<SampleCode code={defaultsCode} />} />
      </DocsSection>

      <DocsSection title="Validate function">
        <p>
          <code>validate</code> returns a message, or <code>null</code> to accept. It replaces the
          default check, so test the type yourself.
        </p>
        <ValidateExample code={<SampleCode code={validateCode} excerpt={validateExcerpt} />} />
      </DocsSection>

      <DocsSection title="Zod schema">
        <p>
          The first failing check of <code>schema</code> gives the message. Add{" "}
          <code>.optional()</code> to let a number cell be empty.
        </p>
        <p>
          Install <code>zod</code> (3.25 or 4) only if you use <code>schema</code>.
        </p>
        <Details summary="Without Zod">
          Gridly does not import Zod. Any object with a Zod-style <code>safeParse</code> works too.
        </Details>
        <SchemaExample code={<SampleCode code={schemaCode} excerpt={schemaExcerpt} />} />
      </DocsSection>

      <DocsSection title="Precedence">
        <p>
          Here <code>validate</code> wins, so the schema never runs. See{" "}
          <Link href="/docs/editing#validation-order">Validation order</Link>.
        </p>
        <PrecedenceExample code={<SampleCode code={precedenceCode} />} />
      </DocsSection>

      <DocsSection title="Custom editors">
        <p>
          <code>commit(value)</code> runs the column&apos;s rules. An invalid value keeps the editor
          open. See <Link href="/docs/custom-cells">Custom cells &amp; editors</Link>.
        </p>
        <CustomEditorExample code={<SampleCode code={customEditorCode} excerpt={customEditorExcerpt} />} />
      </DocsSection>

      <DocsSection title="Paste, cut and fill">
        <p>
          Invalid values are written and block Save. Read-only columns are skipped. See{" "}
          <Link href="/docs/selection-clipboard#copy-cut-and-paste">Copy, cut and paste</Link>.
        </p>
        <PasteExample
          code={<SampleCode code={pasteCode} />}
          sample={<CodeBlock title="Rows to paste (tab-separated)" code={pasteSample} />}
        />
      </DocsSection>

      <DocsSection title="Async checks">
        <p>
          <code>validateAsync</code> checks changed cells that pass the other rules, all at once. A
          newer edit aborts it. See <Link href="/docs/async-validation">Async validation</Link>.
        </p>
        <AsyncExample code={<SampleCode code={asyncCode} />} />
      </DocsSection>

      <DocsSection title="Server errors">
        <p>
          <code>onSubmit</code> returns <code>{"{ errors }"}</code> to reject cells, until their
          values change. See <Link href="/docs/form-errors-submit">Errors &amp; submit</Link>.
        </p>
        <ServerExample code={<SampleCode title="prices-grid.tsx" code={serverCode} excerpt={serverExcerpt} />} />
      </DocsSection>

      <DocsSection title="Error sources and limits">
        <p>
          Every error in <code>form.errors</code> has a <code>source</code>:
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
        <p>
          <code>validate</code> gets the value and its row, so it can{" "}
          <Link href="/docs/editing#compare-two-cells">compare two cells</Link>. A{" "}
          <code>schema</code> sees one value. Rules over several rows, such as a unique code, belong
          in <code>onSubmit</code>.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
