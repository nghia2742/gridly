"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { DocsSearch } from "@/components/docs/docs-search";
import { GitHubLink } from "@/components/github-link";
import { Glyph } from "@/components/glyph";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

const links: Array<{ href: string; label: string; className?: string }> = [
  // On phones the wordmark already links home.
  { href: "/", label: "Overview", className: "hidden sm:flex" },
  { href: "/docs", label: "Docs" },
  { href: "/playground", label: "Playground" },
];

/** `githubStars` comes from the server layout; `null` shows the GitHub link without a count. */
export function SiteHeader({ githubStars = null }: { githubStars?: number | null }) {
  const pathname = usePathname();
  const inDocs = pathname === "/docs" || pathname.startsWith("/docs/");

  return (
    // One floating bar for every page, so it does not move between them.
    <header className="site-header fixed inset-x-0 z-40 mx-auto flex items-center gap-1 pr-1.5 pl-3.5 sm:pl-4">
      <Link
        href="/"
        className="mr-auto inline-flex items-center gap-2.5 text-2xl leading-none font-bold tracking-[-0.05em] text-foreground"
      >
        <Glyph name="gridly" />
        Gridly
      </Link>
      <DocsSearch />
      <nav aria-label="Primary" className="flex items-center gap-1 text-sm">
        {links.map((link) => {
          const active = link.href === "/docs" ? inDocs : pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-9 items-center rounded-lg px-2 font-medium sm:px-3 text-foreground transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                active ? "bg-(--glass-hi)" : "hover:bg-(--glass-lo)",
                link.className,
              )}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
      <GitHubLink stars={githubStars} variant="header" />
      <ThemeToggle />
    </header>
  );
}
