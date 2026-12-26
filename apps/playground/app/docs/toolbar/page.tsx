import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoTabs } from "@/components/docs/demo-tabs";
import { DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";
import { GoodToKnow, HowToUse, Options, TopDemo } from "@/components/docs/frame";
import { ToolbarDemo } from "@/components/demos/toolbar-demo";
import { toolbarCode } from "@/components/demos/demo-code";
import { Keys } from "@/components/keys";

export const metadata: Metadata = {
  title: "Menu bar and menus",
  description:
    "The bar above the grid and the right-click menu: what is in them, your own buttons and items, and narrow screens.",
};

const listCode = `<Grid
  data={orders}
  columns={columns}
  getRowId={(row) => row.id}
  onSubmit={save}
  // Only these, in this order. "|" is a separator.
  toolbar={["undo", "redo", "|", "find", "exportCsv", "save"]}
/>`;

const buttonCode = `const toolbar: GridToolbarItem[] = [
  "default",
  "|",
  // With an icon, the label goes away when the grid gets narrow.
  { id: "import", label: "Import", icon: <UploadIcon />, onSelect: openFile },
  // A control of your own. It is never collapsed.
  { id: "year", render: () => <YearSelect /> },
];`;

const selectionCode = `<Grid
  data={orders}
  columns={columns}
  getRowId={(row) => row.id}
  onSubmit={save}
  // Your buttons in place of Duplicate and Delete. Copy stays.
  renderSelectionActions={({ rowIds, clear }) => (
    <button onClick={() => archive(rowIds).then(clear)}>Archive</button>
  )}
/>`;

const menuCode = `<Grid
  data={orders}
  columns={columns}
  getRowId={(row) => row.id}
  onSubmit={save}
  rowMenu={({ rowIds, columnId }) => [
    { id: "open", label: "Open order", onSelect: () => open(rowIds) },
  ]}
/>`;

const ownFormCode = `const form = useGridForm({ initialData, columns, getRowId, onSubmit: save });

return (
  <>
    <Grid {...form.gridProps} toolbar />
    <GridErrorList form={form} />
  </>
);`;

export default function ToolbarDocsPage() {
  return (
    <DocsPage
      title="Menu bar and menus"
      lead="An editable grid comes with a bar above it and a menu on right-click. Both take your own actions."
    >
      <TopDemo hint="Pick a width and watch the bar fold up; wide ones scroll sideways. Then tick a row, or right-click a cell.">
        <DemoTabs label="Menu bar and menus" title="orders.tsx" code={toolbarCode}>
          <ToolbarDemo />
        </DemoTabs>
      </TopDemo>

      <HowToUse
        steps={[
          {
            text: (
              <>
                Make a column <code>editable</code>: the bar and the menu are there. A read-only
                grid takes <code>toolbar</code> and <code>rowMenu</code>.
              </>
            ),
          },
          {
            text: (
              <>
                Add <code>createRow</code> for Add row, and <code>selectableRows</code> for tick
                boxes.
              </>
            ),
          },
        ]}
      />

      <DocsSection title="Choose the buttons">
        <p>
          Give <code>toolbar</code> a list. <code>&quot;default&quot;</code> stands for the default
          set, and a button that does not apply is left out.
        </p>
        <DocsTable
          head={["Entry", "What it is"]}
          rows={[
            [
              <code key="e">&quot;undo&quot;, &quot;redo&quot;</code>,
              "Undo and redo. Needs a form.",
            ],
            [<code key="e">&quot;addRow&quot;</code>, "Adds a row at the end. Needs createRow."],
            [<code key="e">&quot;find&quot;</code>, "Opens find and replace."],
            [<code key="e">&quot;columns&quot;</code>, "The list of columns, to hide and show."],
            [
              <code key="e">&quot;exportCsv&quot;</code>,
              "Downloads all rows of data with the shown columns. Not in the default set.",
            ],
            [
              <code key="e">&quot;discard&quot;, &quot;save&quot;</code>,
              "At the right end, after the change count. Needs a form.",
            ],
            [<code key="e">&quot;|&quot;</code>, "A separator."],
          ]}
        />
        <CodeBlock title="orders.tsx" code={listCode} />
      </DocsSection>

      <DocsSection title="Add your own button">
        <p>
          Put an object in the list: <code>{"{ id, label, icon?, onSelect, disabled? }"}</code> for
          a button, <code>{"{ id, render }"}</code> for any other control.
        </p>
        <CodeBlock title="toolbar.tsx" code={buttonCode} />
      </DocsSection>

      <DocsSection title="On a narrow grid">
        <p>The bar measures itself, not the screen, and takes the first step that fits.</p>
        <DocsTable
          head={["Step", "What changes"]}
          rows={[
            ["1", "Your buttons with an icon, and Export CSV, lose their labels."],
            [
              "2",
              "Only Save keeps its label, with the number of changes on it. Buttons without an icon move into a three-dot menu.",
            ],
            ["3", "Only undo, redo, add row and Save stay. The rest is in the menu."],
          ]}
        />
      </DocsSection>

      <DocsSection title="Ticked rows">
        <p>
          While rows are ticked, the bar shows their number, Copy, Duplicate (with{" "}
          <code>createRow</code>) and Delete. Rows hidden by a filter are left alone. See{" "}
          <Link href="/docs/row-selection">Select rows</Link>.
        </p>
        <CodeBlock title="orders.tsx" code={selectionCode} />
      </DocsSection>

      <DocsSection title="Right-click menu">
        <p>
          A right-click on a cell, <Keys>Shift + F10</Keys> or the menu key opens it.{" "}
          <code>rowMenu</code> can add your own items, above Delete.
        </p>
        <DocsTable
          head={["Items", "When"]}
          rows={[
            ["Cut, Copy, Paste, Clear contents", "In an editable grid. Read-only: Copy."],
            ["Copy with headers", "Always."],
            ["Open link", "On a link or email cell with a value."],
            ["Filter by the value, Clear filter", "On a filterable column."],
            ["Insert above or below, Duplicate row", "With createRow."],
            ["Delete row", "With a form."],
          ]}
        />
        <CodeBlock title="orders.tsx" code={menuCode} />
      </DocsSection>

      <DocsSection title="With your own form">
        <p>
          A grid that gets <code>gridProps</code> has no bar until you pass <code>toolbar</code>.
          Add the <Link href="/docs/forms">error list</Link> yourself.
        </p>
        <CodeBlock title="orders.tsx" code={ownFormCode} />
      </DocsSection>

      <Options
        rows={[
          ["toolbar", "true, false, or a list of entries.", "On for a grid that runs its form"],
          [
            "rowMenu",
            "true, false, or ({ rowIds, columnId }) => your items.",
            "On in an editable grid",
          ],
          ["renderSelectionActions", "Your buttons while rows are ticked.", "Duplicate, Delete"],
          [
            "renderActions",
            <>
              Your own bar in place of this one. <Link href="/docs/forms">Forms and errors</Link>
            </>,
            "None",
          ],
          ["actions", "false leaves out this bar and the error list.", "On"],
        ]}
      />

      <GoodToKnow
        items={[
          {
            question: "Where do the height and class names go?",
            answer: (
              <>
                The bar, the grid and the pager share one frame, which gets <code>className</code>.
                A <code>height</code> in pixels is the grid without the bar. A text such as{" "}
                <code>&quot;100%&quot;</code> is the whole frame.
              </>
            ),
          },
          {
            question: "How does it work with a keyboard and a screen reader?",
            answer: (
              <>
                The bar is one Tab stop; arrows, <Keys>Home</Keys> and <Keys>End</Keys> move in it.
                Icon buttons have a name and a tooltip. In the menu, arrows move and{" "}
                <Keys>Escape</Keys> gives the focus back to the cell.
              </>
            ),
          },
          {
            question: "What does the status text say?",
            answer:
              "Changed cells, added and deleted rows, a running check and the result of the last save. On a narrow grid a save result shows as a line under the bar.",
          },
          {
            question: "What if the browser refuses Paste?",
            answer:
              "A browser can ask before it lets a page read the clipboard, or refuse. The grid then says to press Ctrl+V (⌘V on a Mac).",
          },
          {
            question: "Which rows do the menu items act on?",
            answer:
              "Inside a selection, all its rows. On a ticked row, Duplicate and Delete take every ticked row that is shown. With rows from a server, rows are added at the end only.",
          },
          {
            question: "Is there a menu on a phone?",
            answer:
              "No: a long press selects cells. Use the bar and the tick boxes. Links and text fields keep the browser's own menu.",
          },
          {
            question: "Can I translate the texts?",
            answer: (
              <>
                Yes, see the groups <code>toolbar</code>, <code>form</code> and <code>rows</code> on{" "}
                <Link href="/docs/translation">Translation</Link>.
              </>
            ),
          },
        ]}
      />
    </DocsPage>
  );
}
