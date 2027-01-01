import Link from "next/link";
import type { ReactNode } from "react";
import { DirectoryGridDemo } from "@/components/demos/directory-grid";
import { CodeBlock } from "@/components/docs/code-block";
import { docsGroups } from "@/components/docs/docs-pages";
import { DemoVideo } from "@/components/home/demo-video";
import { GitHubMark, LineIcon } from "@/components/line-icon";
import { GITHUB_REPO_URL } from "@/lib/github";
import type { Metadata } from "next";
import { CellField } from "@/components/home/cell-field";
import { PasteDemo } from "@/components/home/paste-demo";
import { People, TryEdit } from "@/components/home/try-demos";
import { getGitHubStars } from "@/lib/github";
import { getNpmDownloads } from "@/lib/npm";

const code = `const columns = [
  { id: "name", header: "Product" },
  {
    id: "price",
    header: "Price",
    editable: true,
    schema: z.number().min(1, "Price must be 1 or more"),
  },
];

<Grid
  data={products}
  columns={columns}
  getRowId={(product) => product.id}
  onSubmit={({ changedRows }) => saveProducts(changedRows)}
/>`;

export const metadata: Metadata = {
  title: { absolute: "Gridly — Reusable React data grid" },
  description:
    "Gridly is a typed React data grid with editing, validation, selection, clipboard, fill, undo, sorting, filtering, CSV, controlled state, theming and virtualization.",
};

/** The problem in the reader's words, crossed out as it scrolls in, then the answer. */
function Solved({
  problem,
  answer,
  children,
}: {
  problem: string;
  answer: string;
  children?: ReactNode;
}) {
  return (
    <div className="solved">
      <h2>
        <span className="solved-problem">
          <span>{problem}</span>
        </span>{" "}
        <span className="solved-answer">{answer}</span>
      </h2>
      {children ? <p>{children}</p> : null}
    </div>
  );
}
const More = ({ href, children }: { href: string; children: ReactNode }) => (
  <Link href={href} className="home-more">
    {children}
  </Link>
);

export default async function HomePage() {
  // Both are fetched on the server and revalidated hourly; `null` leaves the figure out.
  const [stars, downloads] = await Promise.all([getGitHubStars(), getNpmDownloads()]);
  return (
    <>
      <section aria-label="Gridly overview" className="intro bg-hero text-hero-foreground">
        <CellField />
        <h1 className="intro-title">
          <span>Less code.</span> <span>More done.</span>
        </h1>
        <div className="intro-side">
          <p className="intro-lead">The React table people edit like a spreadsheet.</p>
          <p>Paste from Excel, fill down, undo. Your app gets only the rows that changed.</p>
          <ul className="intro-facts">
            {stars === null ? null : (
              <li>
                <a href={GITHUB_REPO_URL} target="_blank" rel="noreferrer">
                  <GitHubMark />
                  {stars.toLocaleString("en-US")} {stars === 1 ? "star" : "stars"}
                </a>
              </li>
            )}
            {downloads === null ? null : (
              <li>
                <a
                  href="https://www.npmjs.com/package/@niano/gridly"
                  target="_blank"
                  rel="noreferrer"
                >
                  <LineIcon name="download" />
                  {downloads.toLocaleString("en-US")} npm downloads
                </a>
              </li>
            )}
          </ul>
          <div className="intro-go">
            <Link href="/docs" className="hero-cta">
              Get started
            </Link>
            <Link href="/playground" className="hero-cta-secondary">
              Open the playground
            </Link>
          </div>
        </div>
      </section>
      <div className="home-page mx-auto flex w-full max-w-[1400px] flex-col gap-2 p-2 sm:p-3">
        <section className="paste">
          <div className="paste-head">
            <h2 className="home-h2">
              Paste messy Excel.
              <br /> Save clean data.
            </h2>
            <p>
              Every pasted cell is checked. Wrong ones stay marked until they are fixed, and your
              app only gets good rows.
            </p>
          </div>
          <PasteDemo />
        </section>

        <section className="pair pair--box band cell-corner [--cell-opacity:0.05]">
          <div>
            <Solved problem="Editing 50 rows means 50 forms." answer="Edit them all in the table.">
              Double-click, type, drag the corner down. One Save sends every change together, and
              Undo takes any step back.
            </Solved>
            <More href="/docs/editing">How editing works</More>
          </div>
          <TryEdit />
        </section>

        <section className="pair">
          <div>
            <Solved
              problem="A table, a form library and the code between them."
              answer="One component."
            >
              Mark a column as editable and the table is the form. Rules live on the column, as a
              Zod schema or a plain function.
            </Solved>
            <More href="/docs/bulk-edit">Build your first table</More>
          </div>
          <div className="min-w-0">
            <CodeBlock title="product-table.tsx" code={code} />
          </div>
        </section>

        <section className="wide band cell-corner [--cell-opacity:0.14]">
          <div className="wide-head">
            <Solved problem="10,000 rows freeze the page." answer="Scroll them here.">
              Only the rows you can see are in the document. Sorting and filtering still use all of
              them.
            </Solved>
            <More href="/playground?rows=1000000">Try 1,000,000 rows</More>
          </div>
          <People />
        </section>

        <section className="pair pair--flip">
          <div>
            <Solved
              problem="It looks like someone else's app."
              answer="Change a few CSS variables."
            >
              Colours, spacing, borders and type are yours, in light and dark. The library needs no
              Tailwind.
            </Solved>
            <More href="/themes">Make your theme</More>
          </div>
          <div className="min-w-0">
            <DirectoryGridDemo
              defaultCustomTheme
              showThemeToggle
              className="bg-(--gridly-color-bg) p-0"
            />
          </div>
        </section>

        <section className="pair pair--box pair--video band cell-corner [--cell-opacity:0.05]">
          <div>
            <h2 className="home-h2">See all of it in under four minutes</h2>
          </div>
          <DemoVideo />
        </section>

        <section className="home-guides">
          <h2 className="home-h2">What does your table need to do?</h2>
          <div>
            {docsGroups.map((group) => (
              <div key={group.title}>
                <h3>{group.title}</h3>
                <ul>
                  {group.pages.map((page) => (
                    <li key={page.href}>
                      <Link href={page.href}>
                        <LineIcon name={page.icon} />
                        {page.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
