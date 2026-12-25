import type { Metadata } from "next";
import Link from "next/link";
import { DirectoryGridDemo } from "@/components/demos/directory-grid";
import { CodeBlock } from "@/components/docs/code-block";
import { docsGroups } from "@/components/docs/docs-pages";
import { DemoVideo } from "@/components/home/demo-video";
import { HomeHero } from "@/components/home/home-hero";
import { PasteDemo } from "@/components/home/paste-demo";
import { RowsDemo } from "@/components/home/rows-demo";

export const metadata: Metadata = {
  title: { absolute: "Gridly — Reusable React data grid" },
  description:
    "Gridly is a typed React data grid with editing, validation, selection, clipboard, fill, undo, sorting, filtering, CSV, controlled state, theming and virtualization.",
};

const productTable = `"use client";

import { z } from "zod";
import { Grid, type GridColumnDef } from "@niano/gridly";

type Product = { id: string; name: string; price: number };

const columns: GridColumnDef<Product>[] = [
  { id: "name", header: "Product" },
  {
    id: "price",
    header: "Price",
    editable: true,
    schema: z.number().min(1, "Price must be 1 or more"),
  },
];

export function ProductTable({ initial }: { initial: Product[] }) {
  return (
    <Grid
      data={initial}
      columns={columns}
      getRowId={(product) => product.id}
      onSubmit={({ changedRows }) => saveProducts(changedRows)}
    />
  );
}`;

const h2 = "text-[clamp(2rem,5vw,4.5rem)] leading-none font-bold tracking-[-0.045em]";
const textLink =
  "rounded-sm font-semibold text-link underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring";

export default function HomePage() {
  return (
    <div className="home-page mx-auto flex w-full max-w-[1400px] flex-col gap-2 p-2 pt-(--header-height) sm:p-3 sm:pt-(--header-height)">
      <HomeHero />

      <section aria-labelledby="demo-heading" className="px-3 pt-16 sm:px-5 lg:pt-28">
        <div className="site-scroll-enter mb-10 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <h2 id="demo-heading" className={h2}>
            See it
            <br /> at work
          </h2>
          <p className="max-w-[44ch] text-lg leading-normal">
            Sort and filter 10,000 rows, paste a block with mistakes in it, fix them and save, in
            under four minutes.
          </p>
        </div>
        <DemoVideo />
      </section>

      <section aria-labelledby="paste-heading" className="px-3 py-16 sm:px-5 lg:py-28">
        <div className="site-scroll-enter mb-10 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <h2 id="paste-heading" className={h2}>
            Paste from
            <br /> a spreadsheet
          </h2>
          <p className="max-w-[44ch] text-lg leading-normal">
            Each value is checked against its column. One that fails stays in its cell, marked with
            the reason, so you can fix it in place.
          </p>
        </div>
        <PasteDemo />
      </section>

      <section
        aria-labelledby="data-heading"
        className="band grid cell-corner items-center gap-x-10 gap-y-8 rounded-lg [--cell-opacity:0.05] px-3 py-12 sm:px-5 lg:grid-cols-12 lg:py-20"
      >
        <div className="site-scroll-enter lg:col-span-5">
          <h2 id="data-heading" className={h2}>
            Your data
            <br /> stays yours
          </h2>
          <div className="mt-8 flex max-w-[44ch] flex-col gap-4 text-lg leading-normal">
            <p>
              Pass an array and mark columns as editable. Edits, pastes, fills and undos stay a
              draft until you save, and then every change arrives at once through{" "}
              <code className="text-[0.9em]">onSubmit</code>.
            </p>
            <p>
              Rules live on the column, as a Zod schema or a plain function. Selection, sorting,
              filters and column layout can live in your state too, or stay inside the grid.
            </p>
            <p>
              <Link
                href="/docs/controlled-state"
                className="rounded-sm font-semibold underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-paper"
              >
                How controlled state works
              </Link>
            </p>
          </div>
        </div>
        <div className="site-scroll-enter min-w-0 lg:col-span-7">
          <CodeBlock title="product-table.tsx" code={productTable} />
        </div>
      </section>

      <section
        aria-labelledby="rows-heading"
        className="cell-corner rounded-lg bg-secondary [--cell-opacity:0.6] p-2 pt-12 sm:p-3 sm:pt-16 lg:pt-24 [&>:is(h2,p)]:px-1 sm:[&>:is(h2,p)]:px-2"
      >
        <RowsDemo />
      </section>

      <section
        aria-labelledby="theme-heading"
        className="grid items-center gap-x-10 gap-y-8 px-3 py-16 sm:px-5 lg:grid-cols-12 lg:py-28"
      >
        <div className="site-scroll-enter lg:col-span-4">
          <h2 id="theme-heading" className={h2}>
            Looks like your app
          </h2>
          <p className="mt-6 max-w-[40ch] text-lg leading-normal">
            Colours, spacing, borders and type are CSS variables. Light and dark mode are built in,
            and you can force either one. Cells render your own components, like these status
            badges. The library needs no Tailwind.
          </p>
          <p className="mt-4 text-lg">
            <Link href="/docs/theming" className={textLink}>
              See every variable
            </Link>
          </p>
        </div>
        <div className="min-w-0 lg:col-span-8">
          <DirectoryGridDemo
            defaultCustomTheme
            showThemeToggle
            className="bg-(--gridly-color-bg) p-0"
          />
        </div>
      </section>

      <section
        aria-labelledby="docs-heading"
        className="rounded-lg bg-card px-3 py-12 sm:px-5 lg:py-20"
      >
        <h2 id="docs-heading" className={h2}>
          Read the docs
        </h2>
        <div className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-[1.1fr_1.3fr_1.2fr_1fr_1.1fr]">
          {docsGroups.map((group) => (
            <div key={group.title} className="site-scroll-enter">
              <h3 className="text-base text-muted-foreground">{group.title}</h3>
              <ul className="mt-2 flex flex-col">
                {group.pages.map((page) => (
                  <li key={page.href}>
                    <Link
                      href={page.href}
                      className="inline-flex min-h-11 items-center rounded-sm text-lg font-semibold underline-offset-4 transition-colors hover:text-link hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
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
  );
}
