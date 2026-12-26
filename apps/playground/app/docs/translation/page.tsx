import type { Metadata } from "next";
import Link from "next/link";
import { TranslationDemo } from "@/components/demos/translation-demo";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";

export const metadata: Metadata = {
  title: "Texts and translation",
  description:
    "Replace or translate every text of the grid with labels, and set how dates and amounts look.",
};

const labelsCode = `import { Grid, type GridLabelOverrides } from "@niano/gridly";

// Outside the component, so it stays the same object.
const vietnamese: GridLabelOverrides = {
  menu: { hide: "Ẩn cột", pin: "Ghim" },
  form: {
    save: "Lưu thay đổi",
    discard: "Bỏ thay đổi",
    // A text with a value in it is a function.
    changedCells: (count) => \`\${count} ô đã sửa\`,
  },
  cells: { invalidNumber: "Số không hợp lệ" },
};

<Grid
  labels={vietnamese}
  data={rows}
  columns={columns}
  getRowId={(row) => row.id}
  onSubmit={save}
/>;`;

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
  ["form", "The bar with Save changes and Discard"],
  ["draft", "“Unsaved changes restored” after a reload"],
  ["rows", "The row menu, and the count of added and deleted rows"],
  ["errors", "The list of errors"],
  ["cells", "Error messages of the cell types, such as “Invalid number”"],
  ["rowSelection", "The checkboxes and the bar over them"],
  ["pagination", "The bar with the pages"],
  ["summary", "Names of the totals"],
  ["server", "Messages about rows that are not loaded, and “Try again”"],
  ["view", "Loading and fit to content"],
];

export default function TranslationDocsPage() {
  return (
    <DocsPage
      title="Texts and translation"
      lead="Gridly speaks English. Pass your own texts to change a word or the whole language."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Switch the language, then open a column menu, edit a price or press Ctrl/Cmd + F.
        </DemoCaption>
        <TranslationDemo />
      </DocsSection>

      <DocsSection title="Replace the texts">
        <p>
          Pass <code>labels</code> with only the texts you want to change. The rest stays English.
        </p>
        <CodeBlock title="orders-grid.tsx" code={labelsCode} />
        <p>
          Do you run the form yourself? Pass the same object to <code>useGridForm</code> and to the
          error list, because the form writes the error messages.
        </p>
        <CodeBlock title="orders-form.tsx" code={formCode} />
      </DocsSection>

      <DocsSection title="The groups">
        <DocsTable
          head={["Group", "Texts"]}
          rows={groups.map(([name, texts]) => [<code key="name">{name}</code>, texts])}
        />
        <p>
          Import <code>defaultLabels</code> to see every text in English. Your editor completes the
          names too. Labels also hold the texts for screen readers.
        </p>
      </DocsSection>

      <DocsSection title="Dates and amounts">
        <p>
          <code>labels</code> does not change how values look. Set <code>locale</code> on the column.
        </p>
        <CodeBlock title="columns.tsx" code={localeCode} />
        <p>
          The locale also sets which separators a paste may use. The order of day and month is a
          separate choice, <code>dateOrder</code>. See{" "}
          <Link href="/docs/cell-types#pasted-dates-and-amounts">Pasted dates and amounts</Link>.
        </p>
      </DocsSection>

      <DocsSection title="What stays as it is">
        <ul>
          <li>Column headers and option labels: they are yours, so translate them in your columns.</li>
          <li>The browser&apos;s own date field and drop-down follow the browser&apos;s language.</li>
          <li>
            Error messages of <code>importCsv</code>, and “Couldn&apos;t check this value” when an
            async check fails, are English.
          </li>
        </ul>
      </DocsSection>
    </DocsPage>
  );
}
