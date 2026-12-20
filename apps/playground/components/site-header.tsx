"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Glyph } from "@/components/glyph";
import { LineIcon } from "@/components/line-icon";
import { cn } from "@/lib/utils";

const links: Array<{ href: string; label: string; className?: string }> = [
  // On phones the wordmark already links home, and Playground replaces the button.
  { href: "/", label: "Overview", className: "hidden sm:block" },
  { href: "/docs", label: "Docs" },
  { href: "/docs/api", label: "API" },
  { href: "/playground", label: "Playground", className: "sm:hidden" },
];

export function SiteHeader() {
  const pathname = usePathname();
  // /docs/api matches both Docs and API; only the most specific link is current.
  const activeHref = links
    .filter(({ href }) => pathname === href || (href !== "/" && pathname.startsWith(`${href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <header className="mx-auto flex w-full max-w-[1400px] flex-wrap items-center justify-between gap-3 px-2 py-3 sm:px-3 sm:py-4">
      <Link
        href="/"
        className="inline-flex items-center gap-2.5 text-[1.75rem] leading-none font-bold tracking-[-0.05em] text-foreground"
      >
        <Glyph name="gridly" />
        Gridly
      </Link>
      <nav
        aria-label="Primary"
        className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm sm:gap-x-5"
      >
        {links.map((link) => {
          const active = link.href === activeHref;
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "rounded-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring",
                active
                  ? "text-foreground underline underline-offset-4"
                  : "text-muted-foreground hover:text-foreground",
                link.className,
              )}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
      <Link
        href="/playground"
        aria-current={activeHref === "/playground" ? "page" : undefined}
        className="hidden h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 sm:inline-flex text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:translate-y-px"
      >
        <LineIcon name="play" />
        Open playground
      </Link>
    </header>
  );
}
