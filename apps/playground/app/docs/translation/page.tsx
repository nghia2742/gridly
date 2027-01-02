import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoTabs } from "@/components/docs/demo-tabs";
import { DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";
import { GoodToKnow, HowToUse, Options, TopDemo } from "@/components/docs/frame";
import { TranslationDemo } from "@/components/demos/translation-demo";
import { translationCode } from "@/components/demos/demo-code";

export const metadata: Metadata = {
  title: "Translation",
  description:
    "Replace or translate every text of the grid with labels, and set how dates and amounts look.",
};

const formCode = `const form = useGridForm({ initialData, columns, getRowId, labels: vietnamese });

<Grid {...form.gridProps} labels={vietnamese} />
<GridErrorList form={form} labels={vietnamese} />`;

const localeCode = `{
  id: "price",
  header: "Giá",
  editor: "number",
  format: { style: "currency", currency: "VND" },
  locale: "vi-VN", // 1.200.000 ₫
}`;

const groups: Array<[string, string]> = [
  ["grid", "Messages about copy, paste, fill and undo, and “No matching rows”"],
  ["menu", "The column menu: sort, pin, move, width, hide"],
  ["filter", "The fields of a filter"],
  ["filterConditions", "“Contains”, “Greater than”, “Before” and the others"],
  ["find", "The find and replace bar"],
  ["editor", "Names of the open editor and the drop-down"],
  ["toolbar", "The buttons of the bar above the grid"],
  ["form", "Save, Discard, the change count and the result of a save"],
  ["draft", "“Unsaved changes restored” after a reload"],
  ["rows", "The right-click menu, and the count of added and deleted rows"],
  ["errors", "The list of errors"],
  ["cells", "Error messages of the cell types, such as “Invalid number”"],
  ["rowSelection", "The checkboxes and the number of ticked rows"],
  ["pagination", "The bar with the pages"],
  ["summary", "Names of the totals"],
  ["server", "Messages about rows that are not loaded, and “Try again”"],
  ["view", "Loading and fit to content"],
];

export default function TranslationDocsPage() {
  return (
    <DocsPage title="Translation" lead="Gridly speaks English. Pass your own texts for a word or a whole language.">
      <TopDemo hint="Switch the language, then open a column menu or press Ctrl/Cmd + F.">
        <DemoTabs label="Translation" title="orders-grid.tsx" code={translationCode}>
          <TranslationDemo />
        </DemoTabs>
      </TopDemo>

      <HowToUse
        steps={[
          {
            text: (
              <>
                Pass <code>labels</code> with only the texts you want to change.
              </>
            ),
          },
          {
            text: (
              <>
                Running the form yourself? Pass the same object to <code>useGridForm</code> and to
                the error list, because the form writes the messages.
              </>
            ),
            code: <CodeBlock title="orders-form.tsx" code={formCode} />,
          },
        ]}
      />

      <DocsSection title="The groups" anchors={["replace-the-texts"]}>
        <p>
          Import <code>defaultLabels</code> to see every English text. Labels also hold the texts for
          screen readers.
        </p>
        <DocsTable
          head={["Group", "Texts"]}
          rows={groups.map(([name, texts]) => [<code key="name">{name}</code>, texts])}
        />
      </DocsSection>

      <DocsSection title="Dates and amounts">
        <p>
          <code>labels</code> does not change how values look. Set <code>locale</code> once on the grid,
          such as <code>{`<Grid locale="vi-VN">`}</code>. A column&apos;s own <code>locale</code> wins.
        </p>
        <CodeBlock title="columns.tsx" code={localeCode} />
      </DocsSection>

      <Options
        rows={[
          ["labels", "Your texts in place of the English ones. On Grid, useGridForm and GridErrorList.", "English"],
          ["locale", "On Grid or a column: how dates and amounts look.", '"en-US"'],
          ["dateOrder", 'Column: how 01/02/2026 is read, "dmy" or "mdy".', "Not set: an error"],
        ]}
      />

      <GoodToKnow
        items={[
          {
            question: "Does the locale set the order of day and month?",
            answer: (
              <>
                No, that is <code>dateOrder</code>. The locale also sets which separators a paste may
                use. <Link href="/docs/cell-types#what-a-paste-reads">What a paste reads</Link>
              </>
            ),
          },
          {
            question: "What stays as it is?",
            id: "what-stays-as-it-is",
            answer: (
              <ul className="list-disc pl-5">
                <li>Column headers and option labels: translate them in your columns.</li>
                <li>
                  The browser&apos;s date field and drop-down follow the browser&apos;s language.
                </li>
                <li>
                  Errors of <code>importCsv</code>, and “Couldn&apos;t check this value” when an
                  async check fails, are English.
                </li>
              </ul>
            ),
          },
        ]}
      />
    </DocsPage>
  );
}
