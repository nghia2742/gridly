import type { Metadata } from "next";
import Link from "next/link";
import { AnnotatedSample } from "@/components/docs/annotated-sample";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoTabs } from "@/components/docs/demo-tabs";
import { DocsPage, DocsSection } from "@/components/docs/docs-page";
import { GoodToKnow, HowToUse, Options, TopDemo } from "@/components/docs/frame";
import { ServerDataDemo } from "@/components/demos/server-data-demo";
import { serverDataCode } from "@/components/demos/demo-code";

export const metadata: Metadata = {
  title: "Server data",
  description:
    "Show a table too large to load at once: the server sorts and filters, and unsaved edits are kept.",
};

const hookCode = `import { Grid, useGridServerData } from "@niano/gridly";

const orders = useGridServerData<Order>({
  getRowId: (row) => row.id,
  getRows: async ({ start, end, sorting, filters, signal }) => {
    const response = await fetch("/api/orders/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ start, end, sorting, filters }),
      signal,
    });
    if (!response.ok) throw new Error("Could not load");
    // { rows: [...], rowCount: 20000 }
    return response.json();
  },
});

return <Grid {...orders.gridProps} columns={columns} onSubmit={save} />;`;

const answerCode = `// The request for the second block, sorted by price:
{
  start: 100,
  end: 200, // not included
  sorting: [{ id: "price", desc: true }],
  filters: [{ id: "status", value: { operator: "anyOf", values: ["open"] } }],
}

// Your answer:
{
  rows: [/* 100 rows */],
  rowCount: 6667,             // rows that pass the filters
  totals: { price: 3401220 }, // optional, for columns with a summary
}`;

const sortCode = `-- id is unique, so rows with the same price keep their order
SELECT * FROM orders
WHERE status IN ('open')
ORDER BY price DESC, id
LIMIT 100 OFFSET 100;`;

const formCode = `const orders = useGridServerData<Order>({ getRows, getRowId });
const form = useGridForm({ ...orders.formOptions, columns, onSubmit: save });

return <Grid {...form.gridProps} />;`;

const conflictCode = `form.conflicts;
// [{ rowId: "o7", columnId: "price", previous: 40, next: 45, server: 42 }]

form.rowConflicts;
// [{ kind: "deleted-row-changed", rowId: "o8", server: { id: "o8", price: 42 } },
//  { kind: "edited-row-deleted", rowId: "o9" }]`;

const manualCode = `const [sorting, setSorting] = useState<GridSortingState>([]);
const [filters, setFilters] = useState<GridColumnFiltersState>([]);
const { data: rows = [], isFetching } = useOrders({ page, sorting, filters });

<Grid
  data={rows}
  columns={columns} // no editable column
  getRowId={(row) => row.id}
  manualSorting
  sorting={sorting}
  onSortingChange={setSorting}
  manualFiltering
  columnFilters={filters}
  onColumnFiltersChange={setFilters}
  loading={isFetching}
/>;`;

const choicesCode = `{
  id: "country",
  header: "Country",
  filterable: true,
  // The loaded rows do not tell which values there are.
  filterChoices: ["Germany", "Vietnam", { value: "us", label: "United States" }],
}`;

export default function ServerDataDocsPage() {
  return (
    <DocsPage
      title="Server data"
      lead="For a table too large to load at once. The server sorts and filters; rows load as the user scrolls."
    >
      <TopDemo hint="Scroll far down and edit a cell. Sort or filter, come back, and the edit is still there.">
        <DemoTabs label="Server data" title="orders.tsx" code={serverDataCode}>
          <ServerDataDemo />
        </DemoTabs>
        <p className="text-sm text-muted-foreground">
          The server is part of this page and waits a moment before every answer.
        </p>
      </TopDemo>

      <HowToUse
        steps={[
          {
            text: (
              <>
                Call <code>useGridServerData</code> with <code>getRows</code> and spread its{" "}
                <code>gridProps</code> onto <code>Grid</code>.
              </>
            ),
          },
          {
            text: (
              <>
                Answer each request with <code>{"{ rows, rowCount }"}</code>.
              </>
            ),
          },
          {
            text: (
              <>
                End the server&apos;s sort with a unique column, or rows with equal values can move
                between two requests.
              </>
            ),
          },
        ]}
      />

      <DocsSection title="Load the rows in view">
        <p>
          When a request fails, the grid shows &quot;Try again&quot;. It does not retry by itself.
        </p>
        <AnnotatedSample
          title="orders-grid.tsx"
          code={hookCode}
          notes={[
            {
              title: "A unique ID",
              body: "Unique over all rows of the server, not only the loaded ones.",
              at: "getRowId:",
            },
            {
              title: "One block of rows",
              body: "Called for the rows in view, 100 at a time. Pass on the signal.",
              at: ["getRows: async", "return response.json"],
            },
            {
              title: "Connect the grid",
              body: "The props carry rows, sort, filters and loading state.",
              at: "orders.gridProps",
            },
          ]}
        />
      </DocsSection>

      <DocsSection title="What your server answers">
        <p>
          The filter shapes are in <Link href="/docs/api#state-types">State types</Link>. Check column
          names and values before you use them in a query.
        </p>
        <CodeBlock title="request and answer" code={answerCode} />
        <CodeBlock title="orders.sql" code={sortCode} />
      </DocsSection>

      <DocsSection title="Edit and save">
        <p>
          Editable columns keep a draft while the user scrolls, sorts and filters. To run the form
          yourself, spread <code>formOptions</code>.
        </p>
        <CodeBlock title="orders-form.tsx" code={formCode} />
      </DocsSection>

      <DocsSection title="Without the hook">
        <p>
          For a read-only table you load yourself, set <code>manualSorting</code> and{" "}
          <code>manualFiltering</code>. <strong>Use the hook when cells can be edited</strong>: each
          new <code>data</code> array starts the form again and drops unsaved edits.
        </p>
        <CodeBlock title="orders-page.tsx" code={manualCode} />
        <p>
          Name the values of a checklist filter with <code>filterChoices</code>.
        </p>
        <CodeBlock title="columns.tsx" code={choicesCode} />
      </DocsSection>

      <DocsSection title="Limits">
        <ul>
          <li>
            <strong>Select all, find, and the header checkbox see only loaded rows.</strong> Copy,
            paste and fill do not cross rows that are not loaded.
          </li>
          <li>
            <strong>
              <code>exportCsv</code> writes only the rows you give it.
            </strong>{" "}
            Make a full export on your server.
          </li>
          <li>
            <strong>There is a highest number of rows</strong>, set by how tall a browser element can
            be. We have not measured it. Let users filter very large tables first.
          </li>
          <li>
            <strong>No rows are in the server-rendered page.</strong> Grey placeholder rows show
            until the first request answers.
          </li>
        </ul>
      </DocsSection>

      <Options
        head="Name"
        rows={[
          ["getRows", "({ start, end, sorting, filters, signal }) => { rows, rowCount, totals? }.", "Required"],
          ["getRowId", "An ID unique over all rows of the server.", "Required"],
          ["pageSize", "Rows in one request.", "100"],
          ["queryKey", "Text for anything else the rows depend on. A new value starts from the top.", "None"],
          [<code key="n">rows, rowCount</code>, "Result: the loaded rows, and how many pass the filters.", "—"],
          [<code key="n">loading, error, retry()</code>, "Result: for your own messages.", "—"],
          [<code key="n">refresh()</code>, "Result: loads the rows in view again. Unsaved edits stay.", "—"],
        ]}
      />

      <GoodToKnow
        items={[
          {
            question: "What if someone else changes a cell the user edited?",
            answer: (
              <>
                The edit stays and the grid says &quot;1 cell also changed on the server&quot;.{" "}
                <code>form.conflicts</code> has both values. A save still sends the edit, so your
                server decides.
                <CodeBlock title="conflicts" code={conflictCode} />
              </>
            ),
          },
          {
            question: "What about rows that someone deleted?",
            answer: (
              <>
                <code>form.rowConflicts</code> lists them. Gridly only knows a row was deleted while
                all rows are loaded without filters; otherwise return an error for it on save.
              </>
            ),
          },
          {
            question: "What is in the submission?",
            answer: (
              <>
                <code>changes</code>, <code>changedRows</code>, <code>addedRows</code> and{" "}
                <code>deletedRows</code> are complete. <code>data</code> has only loaded and edited
                rows, so do not save it as the whole table. After a save the rows load again.
              </>
            ),
          },
          {
            question: "Where do added rows go?",
            answer: (
              <>
                At the end until they are saved and loaded again. Their ID must be unique on the whole
                server, so use <code>crypto.randomUUID()</code>.
              </>
            ),
          },
          {
            question: "Does totals work for all rows?",
            answer: (
              <>
                Send <code>totals</code> for columns with a <code>summary</code>. Without it a total
                says &quot;Sum of loaded rows&quot;. <Link href="/docs/totals">Totals</Link>
              </>
            ),
          },
          {
            question: "Can I keep a draft over a reload?",
            answer: (
              <>
                No: <code>persistDraft</code> is ignored here. Use{" "}
                <Link href="/docs/saving#ask-before-leaving">warnOnLeave</Link>.
              </>
            ),
          },
          {
            question: "Are rows far from the view kept?",
            answer:
              "Once about 5,000 rows are loaded, far ones are dropped and load again later. Edits, selections and the open editor are kept. Going to an edited row that is not loaded scrolls back to it; after another sort or filter its place is unknown, and the grid says so.",
          },
        ]}
      />
    </DocsPage>
  );
}
