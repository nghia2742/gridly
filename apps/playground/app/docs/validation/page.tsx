import type { Metadata } from "next";
import Link from "next/link";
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
      lead="One small grid per rule, each with its code. Every grid is a form: an invalid value stays in its cell as an error, listed below the grid with where it came from."
    >
      <DocsSection title="Built-in defaults">
        <p>
          A column without <code>validate</code> or <code>schema</code> still checks the kind of
          value. The text editor accepts any string. The number editor accepts numbers only, and an
          empty number cell is <code>undefined</code>, which is rejected. A select accepts its options or
          empty, a checkbox a boolean. Without{" "}
          <code>editor</code>, the kind comes from the cell&apos;s original value.
        </p>
        <p>
          <Keys>Enter</Keys> keeps the editor open with the message. Leaving the cell saves the value
          as it is, and the cell shows the error.
        </p>
        <DefaultsExample />
      </DocsSection>

      <DocsSection title="Validate function">
        <p>
          <code>validate</code> receives the value and returns a message, or <code>null</code> to
          accept it. It replaces the default check, so test the type yourself.
        </p>
        <ValidateExample />
      </DocsSection>

      <DocsSection title="Zod schema">
        <p>
          <code>schema</code> takes a Zod schema. The first failing check gives the message. Add{" "}
          <code>.optional()</code> to let a number cell be empty. Zod is optional: Gridly does not
          import it, so install <code>zod</code> (3.25 or 4) in your app only when you use{" "}
          <code>schema</code>. The editor defaults and <code>validate</code> need no Zod. Any
          object with a Zod-style <code>safeParse</code> also works.
        </p>
        <SchemaExample />
      </DocsSection>

      <DocsSection title="Precedence">
        <p>
          Gridly uses the first of <code>validate</code>, <code>schema</code> and the default that
          a column has. With both, the schema is never run.
        </p>
        <PrecedenceExample />
      </DocsSection>

      <DocsSection title="Custom editors">
        <p>
          A custom editor calls <code>commit(value)</code>, which runs the column&apos;s rules. An
          invalid value keeps the editor open with the message under it. See{" "}
          <Link href="/docs/custom-cells">Custom cells &amp; editors</Link>.
        </p>
        <CustomEditorExample />
      </DocsSection>

      <DocsSection title="Paste, cut and fill">
        <p>
          Paste, cut and fill write every value and check it with the same rules. Invalid values
          stay in their cells as errors, so the user fixes them in place. Save is blocked until
          none are left. Read-only columns are skipped.
        </p>
        <PasteExample />
      </DocsSection>

      <DocsSection title="Async checks">
        <p>
          <code>validateAsync</code> checks changed cells that pass the other rules, all at once,
          for example on a server. A newer edit aborts the older check. See{" "}
          <Link href="/docs/async-validation">Async validation</Link>.
        </p>
        <AsyncExample />
      </DocsSection>

      <DocsSection title="Server errors">
        <p>
          <code>onSubmit</code> can return <code>{"{ errors }"}</code> to reject cells. The draft
          is kept and each cell shows its message until its value changes. See{" "}
          <Link href="/docs/form-errors-submit">Errors &amp; submit</Link>.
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
                The column&apos;s <code>validate</code>, <code>schema</code> or editor default
              </>,
            ],
            [
              <code key="async">async</code>,
              <>
                The column&apos;s <code>validateAsync</code>
              </>,
            ],
            [
              <code key="server">server</code>,
              <>
                Cells returned by <code>onSubmit</code>
              </>,
            ],
          ]}
        />
        <p>
          Rules see one value at a time. A rule that compares fields of the same row, such as an
          end date after a start date, is not supported yet; check it in <code>onSubmit</code> and
          return the cell as a server error.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
