import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";

export const metadata: Metadata = {
  title: "Compare with other grids",
  description:
    "How Gridly differs from TanStack Table, AG Grid, react-datasheet-grid, the Dice UI data grid and gridcn, where it is weaker today, and when to pick another library.",
};

/** The day every claim about another library below was read against its official pages. */
const CHECKED_ON = "2026-12-21";
/** The same for the Dice UI data grid and gridcn, which were added later. */
const SHADCN_CHECKED_ON = "2026-12-26";

const sources = {
  tanstackOverview: "https://github.com/TanStack/table/blob/main/docs/overview.md",
  tanstackCellSelection:
    "https://github.com/TanStack/table/blob/main/docs/framework/react/guide/cell-selection.md",
  tanstackVirtualization:
    "https://github.com/TanStack/table/blob/main/docs/framework/react/guide/virtualization.md",
  tanstackFeatures: "https://github.com/TanStack/table/blob/main/docs/guide/features.md",
  tanstackNpm: "https://www.npmjs.com/package/@tanstack/react-table",
  agEditions: "https://www.ag-grid.com/react-data-grid/community-vs-enterprise/",
  agPricing: "https://www.ag-grid.com/license-pricing/",
  agClipboard: "https://www.ag-grid.com/react-data-grid/clipboard/",
  agCellSelection: "https://www.ag-grid.com/react-data-grid/cell-selection/",
  agFillHandle: "https://www.ag-grid.com/react-data-grid/cell-selection-fill-handle/",
  agUndo: "https://www.ag-grid.com/react-data-grid/undo-redo-edits/",
  agValidation: "https://www.ag-grid.com/react-data-grid/cell-editing-validation/",
  agVirtualisation: "https://www.ag-grid.com/react-data-grid/dom-virtualisation/",
  dsgReadme: "https://github.com/nick-keller/react-datasheet-grid#readme",
  dsgNpm: "https://www.npmjs.com/package/react-datasheet-grid",
  dsgRepo: "https://github.com/nick-keller/react-datasheet-grid",
  diceDocs: "https://www.diceui.com/docs/components/data-grid",
  diceRepo: "https://github.com/sadmann7/diceui",
  gridcnSite: "https://gridcn.vercel.app/",
  gridcnDocs: "https://gridcn.vercel.app/docs",
  gridcnValidation: "https://gridcn.vercel.app/docs/editing-cells/validation",
  gridcnAddOns: "https://gridcn.vercel.app/docs/fit-features/add-ons-a-z",
  gridcnUndo: "https://gridcn.vercel.app/docs/clipboard-undo/undo-redo",
  gridlyReadme: "https://github.com/nghia2742/gridly#known-limitations",
};

function Ext({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

const columns = [
  "",
  "Gridly",
  "TanStack Table",
  "AG Grid Community",
  "AG Grid Enterprise",
  "react-datasheet-grid",
  "Dice UI data grid",
  "gridcn",
] as const;

const rows: ReadonlyArray<readonly [string, ...ReactNode[]]> = [
  [
    "What it is",
    "A ready-made React grid component, built on TanStack Table and Virtual.",
    "A headless library: it gives you table logic and state, and you write the markup.",
    "A ready-made grid component.",
    "The same grid with more features, under a commercial licence.",
    "A ready-made spreadsheet-style React component.",
    "An editable data grid component for shadcn/ui, built on TanStack Table and Virtual. You install its code into your project.",
    "An editable data grid for shadcn/ui. You copy its source into your project.",
  ],
  [
    "Editing model",
    "Edits are a draft in a form. Your data does not change until the user saves and onSubmit runs.",
    "Not provided by the table library itself; you build it yourself.",
    "Cell editing with built-in editors.",
    "Cell editing with built-in editors, as in Community.",
    "Controlled: its README passes value and onChange.",
    "Every change calls onDataChange with the new data. No draft with one save is described.",
    "Cell editing in the grid. No draft with one save is mentioned on the pages we read.",
  ],
  [
    "Paste from Excel",
    "Copy, cut and paste as TSV. Values that fail validation are kept and shown as errors. Pasting from a real spreadsheet app is not yet covered by tests.",
    "Not provided; you build it yourself.",
    "Clipboard is an Enterprise feature.",
    "Clipboard copy and paste, using the system clipboard.",
    "Copy and paste to and from Excel and Google Sheets, per its README.",
    "Copy, cut and paste, also from Excel and Google Sheets, once enablePaste is on. Can add rows for a longer paste.",
    "Pastes from Excel, Google Sheets and Numbers, per its docs.",
  ],
  [
    "Range selection and fill handle",
    "Cell ranges, and a drag handle that repeats values or continues a series.",
    "v9 has cell-range selection state. No fill handle is documented.",
    "Range selection and the fill handle are Enterprise features.",
    "Cell selection, with a range handle and a fill handle.",
    "Dragging the corner expands the selection, per its README.",
    "Range selection. No fill handle found in its docs.",
    "Range selection. A fill handle with series is an add-on.",
  ],
  [
    "Validation",
    "Per column: a function, a Zod schema, or the editor's rules, plus async checks. Errors are listed for the whole grid.",
    "Not provided by the table library itself; you build it yourself.",
    "Built-in checks in the provided editors, such as maxLength and number min and max.",
    "As in Community.",
    "No validation found in its README.",
    "Your app checks the values and passes the errors to the grid.",
    "Per column: a function or a Standard Schema. Pasted cells that fail are dropped unless the rule only warns. No list of errors for the whole grid found.",
  ],
  [
    "Undo and redo",
    "Ctrl/Cmd + Z for edits, pastes, cuts, fills, replacements and row changes; the last 100 steps.",
    "Not provided; you build it yourself.",
    "Undo and redo of cell edits is listed as a Community feature. Paste and fill are Enterprise features on their own pages; whether undo covers them is not stated.",
    "Same undo and redo; the page lists copy/paste and the fill handle among the ways cells change.",
    "None found in its README.",
    "Built in.",
    "An add-on, for edits, pastes, fills and row changes; 100 steps by default.",
  ],
  [
    "Row scale and virtualization",
    "Rows are virtualized; 10,000 rows are tested. Columns are virtualized from 30 shown columns. Larger tables can load rows from a server.",
    "No virtualization built in. The docs use TanStack Virtual with it.",
    "Row and column virtualization.",
    "As in Community.",
    "Virtualized rows and columns. Its README says it supports hundreds of thousands of rows; we did not test that.",
    "Virtualized rows and columns. Its docs say it handles 10,000 rows and more; we did not test that.",
    "Draws only the rows and columns in view. Its site says it is tested with 100,000 rows; we did not test that.",
  ],
  [
    "Licensing",
    "MIT.",
    "MIT.",
    "MIT, free for production.",
    "Commercial licence, per developer. Free to test locally.",
    "MIT.",
    "MIT.",
    "Apache-2.0.",
  ],
  [
    "Styling",
    "One optional stylesheet with CSS variables and class names. Tailwind is not required.",
    "None: you write the markup and styles.",
    "Theming system with built-in themes and parameters.",
    "As in Community.",
    "Its README has you import a stylesheet (react-datasheet-grid/dist/style.css).",
    "Tailwind CSS. The code is in your project, so you can change it.",
    "Tailwind CSS 4. The code is in your project, so you can change it.",
  ],
  [
    "Maturity",
    "0.2.0, released 2026-12-25. The API can change in minor versions until 1.0.",
    "v9 is the latest release (9.3.3 on npm).",
    "Version 37 is the latest.",
    "As in Community.",
    "Version 4.11.6, published 2026-03-03. Last commit in the repository: 2026-11-02.",
    "No version number found on the pages we read.",
    "Version 2.5.1 on its site. Needs React 19.",
  ],
];

export default function CompareDocsPage() {
  return (
    <DocsPage
      title="Compare with other grids"
      lead="How Gridly differs from five other grids, where it is weaker, and when to pick another."
    >
      <DocsSection title="When to pick another library" id="when-to-pick-another">
        <p>
          Gridly is our own project. Other libraries were{" "}
          <a href="#how-this-was-checked">checked</a> on {CHECKED_ON}, the Dice UI data grid and gridcn on{" "}
          {SHADCN_CHECKED_ON}.
        </p>
        <DocsTable
          head={["Pick", "If you need"]}
          rows={[
            [
              <strong key="pick">TanStack Table</strong>,
              <>
                Control of every element and style, or you already have a table design system.
                Gridly is built on it, so the same engine is available without Gridly&apos;s
                component. You then build editing, paste and undo yourself.
              </>,
            ],
            [
              <strong key="pick">AG Grid</strong>,
              <>
                Grouping, pivoting, server-side grouping or Excel export, or a vendor with paid
                support, and a commercial licence is acceptable. Community is free but leaves out
                clipboard, range selection and the fill handle.
              </>,
            ],
            [
              <strong key="pick">react-datasheet-grid</strong>,
              <>
                A spreadsheet-style grid that updates your state on every edit and has no form step,
                and you do not need built-in validation or undo.
              </>,
            ],
            [
              <strong key="pick">Dice UI data grid or gridcn</strong>,
              <>
                A shadcn/ui project where you want the source of the grid in your own code, to change
                it as you like. You then also bring in later fixes yourself.
              </>,
            ],
            [
              <strong key="pick">Gridly</strong>,
              <>
                A table that behaves as a form: edits stay a draft, invalid cells are listed, and
                one submit sends every change, under an MIT licence. See{" "}
                <Link href="/docs/forms">Forms and errors</Link>.
              </>,
            ],
          ]}
        />
      </DocsSection>

      <DocsSection title="At a glance" id="at-a-glance">
        <div className="table-scroll" tabIndex={0} role="region" aria-label="Comparison table">
          <table className="min-w-[1500px] text-[0.9375rem]">
            <thead>
              <tr>
                {columns.map((name, index) => (
                  <th key={index} scope="col">
                    {name || "Topic"}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([topic, ...cells]) => (
                <tr key={topic}>
                  <th scope="row">{topic}</th>
                  {cells.map((cell, index) => (
                    <td key={index}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          AG Grid&apos;s price is not shown on its pricing page as we read it: licences for 1 to 10
          developers on internal applications are bought online, and other cases go through its
          sales team. We have not verified any amount.
        </p>
      </DocsSection>

      <DocsSection title="Where Gridly is weaker today" id="where-gridly-is-weaker-today">
        <ul>
          <li>
            <strong>It is new.</strong> The first version, 0.1.0, came out in December 2026. The API can change
            between minor versions until 1.0.
          </li>
          <li>
            <strong>Fewer features than AG Grid.</strong> No row grouping, pivoting or formulas.
            Rows cannot be dragged to another place, and there is no Excel file export. AG Grid Enterprise lists row grouping, pivot tables and a
            server-side row model among its features.
          </li>
          <li>
            <strong>A simpler server mode.</strong> Rows can load from your server as the user
            scrolls (<Link href="/docs/server-data">Server data</Link>), but there are no groups,
            and select all, find and export cover only the loaded rows.
          </li>
          <li>
            <strong>Less tested across browsers.</strong> Automated end-to-end tests run in
            Chromium, Firefox and WebKit (Playwright&apos;s builds, not real Safari). Paste through
            the paste event is covered on all three; copy, cut and Ctrl+V against the real clipboard
            on Chromium only.
          </li>
          <li>
            <strong>Gaps in input testing.</strong> IME composition and touch are only emulated, on
            Chromium. Automation does not cover real devices and input methods, pasting from a real
            spreadsheet application or real Safari.
          </li>
          <li>
            <strong>Clipboard requirements.</strong> Paste uses the browser paste event; copy and
            cut need HTTPS or localhost.
          </li>
          <li>
            <strong>Styling is by CSS variables and class names.</strong> You cannot replace the
            markup.
          </li>
        </ul>
        <p>
          These are the main ones. The full, current list is in the README&apos;s{" "}
          <Ext href={sources.gridlyReadme}>Known limitations</Ext>. See also the Current limits
          section of <Link href="/docs">Getting started</Link>.
        </p>
      </DocsSection>

      <DocsSection title="How this was checked">
        <p>
          Every statement about another library was read on its official documentation, pricing page,
          repository or npm page: the Dice UI data grid and gridcn on {SHADCN_CHECKED_ON}, the others
          on {CHECKED_ON}. Where we could not confirm
          something, the table says so.
        </p>
        <p>
          Libraries change, so check their pages before you decide. Gridly is our own project, so
          read its column with that in mind. Its statements come from these docs and the
          repository&apos;s README.
        </p>
      </DocsSection>

      <DocsSection title="Sources" id="sources">
        <p>
          Read on {CHECKED_ON}; the last two on {SHADCN_CHECKED_ON}.
        </p>
        <ul>
          <li>
            TanStack Table: <Ext href={sources.tanstackOverview}>overview</Ext>,{" "}
            <Ext href={sources.tanstackFeatures}>feature list</Ext>,{" "}
            <Ext href={sources.tanstackCellSelection}>cell selection</Ext>,{" "}
            <Ext href={sources.tanstackVirtualization}>virtualization</Ext>,{" "}
            <Ext href={sources.tanstackNpm}>npm</Ext>.
          </li>
          <li>
            AG Grid: <Ext href={sources.agEditions}>Community vs. Enterprise</Ext>,{" "}
            <Ext href={sources.agPricing}>pricing</Ext>,{" "}
            <Ext href={sources.agClipboard}>clipboard</Ext>,{" "}
            <Ext href={sources.agCellSelection}>cell selection</Ext>,{" "}
            <Ext href={sources.agFillHandle}>fill handle</Ext>,{" "}
            <Ext href={sources.agUndo}>undo and redo</Ext>,{" "}
            <Ext href={sources.agValidation}>validation</Ext>,{" "}
            <Ext href={sources.agVirtualisation}>virtualisation</Ext>.
          </li>
          <li>
            react-datasheet-grid: <Ext href={sources.dsgReadme}>README</Ext>,{" "}
            <Ext href={sources.dsgNpm}>npm</Ext>, <Ext href={sources.dsgRepo}>repository</Ext>.
          </li>
          <li>
            Dice UI data grid: <Ext href={sources.diceDocs}>docs</Ext>,{" "}
            <Ext href={sources.diceRepo}>repository</Ext>.
          </li>
          <li>
            gridcn: <Ext href={sources.gridcnSite}>site</Ext>,{" "}
            <Ext href={sources.gridcnDocs}>docs</Ext>,{" "}
            <Ext href={sources.gridcnValidation}>validation</Ext>,{" "}
            <Ext href={sources.gridcnAddOns}>add-ons</Ext>,{" "}
            <Ext href={sources.gridcnUndo}>undo and redo</Ext>.
          </li>
        </ul>
      </DocsSection>
    </DocsPage>
  );
}
