import type { Metadata } from "next";
import Link from "next/link";
import { Details } from "@/components/docs/details";
import { DocsPage, DocsSection, DocsTable, Keys } from "@/components/docs/docs-page";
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

export const metadata: Metadata = {
  title: "Validation examples",
  description:
    "Live examples of every Gridly validation rule: editor defaults, validate, Zod schema, custom editors, paste, async checks and server errors.",
};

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
        <DefaultsExample />
      </DocsSection>

      <DocsSection title="Validate function">
        <p>
          <code>validate</code> returns a message, or <code>null</code> to accept. It replaces the
          default check, so test the type yourself.
        </p>
        <ValidateExample />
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
        <SchemaExample />
      </DocsSection>

      <DocsSection title="Precedence">
        <p>
          Here <code>validate</code> wins, so the schema never runs. See{" "}
          <Link href="/docs/editing#validation-order">Validation order</Link>.
        </p>
        <PrecedenceExample />
      </DocsSection>

      <DocsSection title="Custom editors">
        <p>
          <code>commit(value)</code> runs the column&apos;s rules. An invalid value keeps the editor
          open. See <Link href="/docs/custom-cells">Custom cells &amp; editors</Link>.
        </p>
        <CustomEditorExample />
      </DocsSection>

      <DocsSection title="Paste, cut and fill">
        <p>
          Invalid values are written and block Save. Read-only columns are skipped. See{" "}
          <Link href="/docs/selection-clipboard#copy-cut-and-paste">Copy, cut and paste</Link>.
        </p>
        <PasteExample />
      </DocsSection>

      <DocsSection title="Async checks">
        <p>
          <code>validateAsync</code> checks changed cells that pass the other rules, all at once. A
          newer edit aborts it. See <Link href="/docs/async-validation">Async validation</Link>.
        </p>
        <AsyncExample />
      </DocsSection>

      <DocsSection title="Server errors">
        <p>
          <code>onSubmit</code> returns <code>{"{ errors }"}</code> to reject cells, until their
          values change. See <Link href="/docs/form-errors-submit">Errors &amp; submit</Link>.
        </p>
        <ServerExample />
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
          Rules see one value at a time. Comparing fields of a row is not supported yet: check it in{" "}
          <code>onSubmit</code> and return a server error.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
