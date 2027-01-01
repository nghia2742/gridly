import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { GridCompare } from "@/components/docs/grid-compare";
import { checkedOn, pasteCheckedOn } from "@/components/docs/grid-compare-data";

export const metadata: Metadata = {
  title: "Compare with other grids",
  description:
    "Gridly next to Dice UI, gridcn, AG Grid Community, AG Grid Enterprise, react-datasheet-grid and Handsontable, feature by feature, and when to choose each.",
};

const sources: ReadonlyArray<{ library: string; links: ReadonlyArray<[string, string]> }> = [
  {
    library: "Dice UI",
    links: [
      ["docs", "https://diceui.com/docs/components/radix/data-grid"],
      ["repository", "https://github.com/sadmann7/diceui"],
    ],
  },
  {
    library: "gridcn",
    links: [
      ["feature matrix", "https://gridcn.vercel.app/docs/fit-features/feature-matrix"],
      ["site", "https://gridcn.vercel.app/"],
      ["docs", "https://gridcn.vercel.app/docs"],
      ["validation", "https://gridcn.vercel.app/docs/editing-cells/validation"],
      ["add-ons", "https://gridcn.vercel.app/docs/fit-features/add-ons-a-z"],
      ["undo and redo", "https://gridcn.vercel.app/docs/clipboard-undo/undo-redo"],
    ],
  },
  {
    library: "AG Grid",
    links: [
      ["Community vs. Enterprise", "https://www.ag-grid.com/react-data-grid/community-vs-enterprise/"],
      ["pricing", "https://www.ag-grid.com/license-pricing/"],
      ["clipboard", "https://www.ag-grid.com/react-data-grid/clipboard/"],
      ["cell selection", "https://www.ag-grid.com/react-data-grid/cell-selection/"],
      ["fill handle", "https://www.ag-grid.com/react-data-grid/cell-selection-fill-handle/"],
      ["undo and redo", "https://www.ag-grid.com/react-data-grid/undo-redo-edits/"],
      ["validation", "https://www.ag-grid.com/react-data-grid/cell-editing-validation/"],
      ["batch editing", "https://www.ag-grid.com/react-data-grid/cell-editing-batch/"],
    ],
  },
  {
    library: "react-datasheet-grid",
    links: [
      ["props", "https://react-datasheet-grid.netlify.app/docs/api-reference/props"],
      ["README", "https://github.com/nick-keller/react-datasheet-grid#readme"],
      ["npm", "https://www.npmjs.com/package/react-datasheet-grid"],
    ],
  },
  {
    library: "Handsontable",
    links: [
      ["license", "https://handsontable.com/docs/software-license/"],
      ["clipboard", "https://handsontable.com/docs/react-data-grid/basic-clipboard/"],
      ["numeric cells", "https://handsontable.com/docs/react-data-grid/numeric-cell-type/"],
      ["npm", "https://www.npmjs.com/package/handsontable"],
    ],
  },
];

const link = "text-link underline underline-offset-4";

function Ext({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={link}>
      {children}
    </a>
  );
}

export default function CompareDocsPage() {
  return (
    <article data-docs-wide className="grid-compare @container">
      <GridCompare />
      <p className="mt-9 max-w-[62ch]">
        Want to write all the markup yourself? Use{" "}
        <Ext href="https://tanstack.com/table">TanStack Table</Ext>. See also
        the{" "}
        <Link href="/docs/forms" className={link}>
          Forms and errors
        </Link>{" "}
        guide for the one-save workflow.
      </p>
      <section id="how-we-checked" className="mt-3.5 max-w-[62ch] scroll-mt-19 md:scroll-mt-8">
        <details>
          <summary className="list-item min-h-11 cursor-pointer py-2.5 font-semibold">
            <h2 className="inline">How we checked</h2>
          </summary>
          <p className="text-muted-foreground">
            Gridly is our own project. We read each library’s docs and published code on {checkedOn}, and
            Handsontable and the pasting rows on {pasteCheckedOn}.
            A cross means no, or that we found nothing about it there. Libraries change, so check
            their pages before you decide. What Gridly does not do yet is listed in the README’s{" "}
            <Ext href="https://github.com/nghia2742/gridly#known-limitations">
              Known limitations
            </Ext>
            .
          </p>
          <ul className="mt-2.5 list-disc pl-5 leading-[1.9]">
            {sources.map(({ library, links }) => (
              <li key={library}>
                {library}:{" "}
                {links.map(([label, href], index) => (
                  <span key={href}>
                    {index > 0 && ", "}
                    <Ext href={href}>{label}</Ext>
                  </span>
                ))}
              </li>
            ))}
          </ul>
        </details>
      </section>
    </article>
  );
}
