"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GitHubLink } from "@/components/github-link";
import { GITHUB_DISCUSSIONS_URL } from "@/lib/github";

const columns = [
  {
    title: "Product",
    links: [
      { href: "/", label: "Overview" },
      { href: "/playground", label: "Playground" },
      { href: "/themes", label: "Theme builder" },
      { href: "/changelog", label: "Changelog" },
    ],
  },
  {
    title: "Documentation",
    links: [
      { href: "/docs", label: "Getting started" },
      { href: "/docs/api", label: "API reference" },
      { href: "/docs/theming", label: "Theming" },
    ],
  },
  {
    title: "Guides",
    links: [
      { href: "/docs/editing", label: "Editing" },
      { href: "/docs/selection-clipboard", label: "Copy and paste" },
      { href: "/docs/controlled-state", label: "Controlled state" },
    ],
  },
];

/** `githubStars` comes from the server layout; `null` shows the GitHub link without a count. */
export function SiteFooter({ githubStars = null }: { githubStars?: number | null }) {
  const pathname = usePathname();
  // The docs end their own text column with a smaller footer.
  if (pathname === "/docs" || pathname?.startsWith("/docs/")) return null;
  return (
    <footer className="bg-ink text-paper">
      <div className="mx-auto grid w-full max-w-[1400px] gap-2 px-2 py-2 sm:px-3 sm:py-3 lg:grid-cols-12">
        <div className="rounded-lg bg-ink-raised p-5 sm:p-8 lg:col-span-8">
          <p className="text-[clamp(4.25rem,16vw,13rem)] leading-[0.8] font-bold tracking-[-0.06em]">
            Gridly
          </p>
          <p className="mt-6 max-w-[34ch] text-base text-paper/70">
            Typed columns, real spreadsheet interaction, and a styling contract that stays out of
            your app&apos;s way.
          </p>
        </div>
        <div className="flex flex-col justify-between gap-8 rounded-lg bg-brand p-5 text-brand-foreground sm:p-8 lg:col-span-4">
          <p className="max-w-[24ch] text-[clamp(1.5rem,2.5vw,2rem)] leading-[1.1] font-semibold tracking-[-0.02em]">
            A small React grid, tested with 1,000,000 rows.
          </p>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-4 gap-y-6 text-sm">
            {columns.map((column) => (
              <div key={column.title} className="flex flex-col gap-2">
                <p className="font-semibold">{column.title}</p>
                {column.links.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="rounded-sm text-brand-foreground/80 transition-colors hover:text-brand-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-foreground"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            ))}
          </nav>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 py-3 text-[13px] text-paper/65 lg:col-span-12">
          <p>Gridly workspace playground. React 18 and 19, Next.js 16.</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <GitHubLink stars={githubStars} variant="footer" />
            <a
              href={GITHUB_DISCUSSIONS_URL}
              className="rounded-sm text-paper/80 transition-colors hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper"
            >
              Questions and ideas
            </a>
          </div>
          <p>Tailwind and shadcn/ui live in the playground only.</p>
        </div>
      </div>
    </footer>
  );
}
