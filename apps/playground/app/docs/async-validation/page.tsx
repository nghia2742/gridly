import type { Metadata } from "next";
import Link from "next/link";
import { AnnotatedSample } from "@/components/docs/annotated-sample";
import { CheckFlow } from "@/components/docs/check-flow";
import { CodeBlock } from "@/components/docs/code-block";
import { Details } from "@/components/docs/details";
import { DemoCaption, DocsPage, DocsSection } from "@/components/docs/docs-page";
import { GridSketch, type GridSketchProps, type SketchCell } from "@/components/docs/grid-sketch";
import { BeforeAfter, PictureList } from "@/components/docs/picture-list";
import { ActionBar, ServerBox, Stack } from "@/components/docs/sketch-parts";
import { FormDemo } from "@/components/demos/form-demo";
import { DemoTabs } from "@/components/docs/demo-tabs";
import { asyncFormCode } from "@/components/demos/demo-code";

export const metadata: Metadata = {
  title: "Async validation",
  description:
    "Check form values on a server with validateAsync: one call per column, aborted when values change, awaited by submit.",
};

const validateCode = `const columns: GridColumnDef<Product>[] = [
  {
    id: "sku",
    header: "SKU",
    editable: true,
    validate: (value) =>
      /^[A-Z]{3}-\\d{3}$/.test(String(value))
        ? null
        : "Use the form ABC-123",
    validateAsync: async (cells, { signal }) => {
      const response = await fetch("/api/skus/check", {
        method: "POST",
        body: JSON.stringify(cells.map((cell) => cell.value)),
        signal,
      });
      const taken: boolean[] = await response.json();
      return cells.map((_, index) =>
        taken[index] ? "This SKU is already in use" : null,
      );
    },
  },
];`;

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

export default function AsyncValidationDocsPage() {
  return (
    <DocsPage
      title="Async validation"
      lead="Let a server check values, such as a unique SKU, without one request per cell."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Change a SKU to <code>TEA-900</code>, which is already in use.
        </DemoCaption>
        <DemoTabs
          label="Async validation"
          title="product-form.tsx"
          code={asyncFormCode}
        >
          <FormDemo asyncSku errorList submit />
        </DemoTabs>
      </DocsSection>

      <DocsSection title="Check a column">
        <PictureList items={batchPicture} />
        <CheckFlow />
        <AnnotatedSample
          title="columns.tsx"
          code={validateCode}
          notes={[
            {
              title: "Local rules first",
              body: "Only values that pass go to the server.",
              at: ["validate: (value)", '"Use the form'],
            },
            {
              title: "All cells at once",
              body: (
                <>
                  Each is <code>{"{ rowId, row, value }"}</code>.
                </>
              ),
              at: "validateAsync:",
            },
            {
              title: "One answer per cell",
              body: (
                <>
                  A message or <code>null</code>, in the same order.
                </>
              ),
              at: ["return cells.map", "      );"],
            },
          ]}
        />
      </DocsSection>

      <DocsSection title="Stale results">
        <PictureList items={stalePicture} />
        <Details summary="Leaving the page">Unmounting the form aborts every check.</Details>
      </DocsSection>

      <DocsSection title="Pending cells">
        <PictureList items={pendingPicture} />
        <CodeBlock title="pending" code={pendingCode} />
        <p>
          Errors join <code>form.errors</code> with <code>source: &quot;async&quot;</code>.
        </p>
        <Details summary="Class and ARIA">
          Pending cells get <code>gridly-cell-pending</code> and{" "}
          <code>aria-busy=&quot;true&quot;</code>.
        </Details>
      </DocsSection>

      <DocsSection title="Failures and submit">
        <PictureList columns={2} items={failurePictures} />
        <p>
          More about <code>submit</code>:{" "}
          <Link href="/docs/form-errors-submit">Errors &amp; submit</Link>.
        </p>
        <Details summary="Equal values">Cells with the same value do not share a result.</Details>
      </DocsSection>
    </DocsPage>
  );
}
