"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { docsPages, type DocsPageEntry } from "@/components/docs/docs-pages";
import { cn } from "@/lib/utils";

function PagerLink({ page, next = false }: { page: DocsPageEntry; next?: boolean }) {
  return (
    <Link
      href={page.href}
      rel={next ? "next" : "prev"}
      className={cn(
        "flex flex-col gap-0.5 rounded-lg bg-secondary px-4 py-3 transition-colors hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        next && "sm:col-start-2 sm:text-right",
      )}
    >
      <span className="text-sm text-muted-foreground">{next ? "Next" : "Previous"}</span>
      <span className="font-semibold">{page.label}</span>
    </Link>
  );
}

/** Links to the neighbouring pages in the order of the navigation. */
export function DocsPager() {
  const pathname = usePathname();
  const index = docsPages.findIndex((page) => page.href === pathname);
  if (index === -1) return null;
  const previous = docsPages[index - 1];
  const next = docsPages[index + 1];
  return (
    <nav aria-label="More pages" className="mt-14 grid max-w-[860px] gap-2 sm:grid-cols-2">
      {previous ? <PagerLink page={previous} /> : null}
      {next ? <PagerLink page={next} next /> : null}
    </nav>
  );
}
