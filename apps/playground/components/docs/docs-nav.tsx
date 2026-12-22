"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { docsGroups, docsPages } from "@/components/docs/docs-pages";
import { LineIcon } from "@/components/line-icon";
import { cn } from "@/lib/utils";

const focusRing =
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring";

function DocsNavLinks({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  const listRef = useRef<HTMLDivElement>(null);

  // In a short window the current page can sit below the fold of the sidebar.
  useEffect(() => {
    const list = listRef.current;
    const current = list?.querySelector("[aria-current='page']");
    if (!list || !current) return;
    const overflow = current.getBoundingClientRect().bottom - list.getBoundingClientRect().bottom;
    if (overflow > 0) list.scrollTop += overflow + 16;
  }, [pathname]);

  return (
    <div
      ref={listRef}
      className="flex min-h-0 flex-1 flex-col gap-5 docs-nav-scroll overflow-y-auto overscroll-contain px-3 pt-3 pb-6 md:pt-5"
    >
            {docsGroups.map((group) => (
              <div key={group.title}>
                <p className="px-3 pb-1.5 text-sm font-semibold">{group.title}</p>
                <ul>
                  {group.pages.map((page) => {
                    const active = pathname === page.href;
                    return (
                      <li key={page.href}>
                        <Link
                          href={page.href}
                          onClick={() => onNavigate?.()}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "relative flex min-h-11 items-center gap-2.5 rounded-md px-3 text-sm leading-snug transition-colors md:min-h-9",
                            active
                              ? "docs-nav-current bg-primary/10 font-semibold text-link"
                              : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                            focusRing,
                          )}
                        >
                          <LineIcon name={page.icon} />
                          {page.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
    </div>
  );
}

/** Left column from 768px; below that a bar that opens the same links. */
export function DocsNav() {
  const pathname = usePathname();
  const menuRef = useRef<HTMLDetailsElement>(null);
  const current = docsPages.find((page) => page.href === pathname);

  return (
    <nav aria-label="Documentation" className="md:flex md:h-full md:flex-col">
      {/* The key closes the menu on navigation; the link of the current page closes it itself. */}
      <details key={pathname} ref={menuRef} className="group md:hidden">
        <summary
          className={cn(
            "flex min-h-13 cursor-pointer list-none items-center justify-between gap-3 px-4 [&::-webkit-details-marker]:hidden",
            focusRing,
          )}
        >
          <span className="text-sm">
            <span className="text-muted-foreground">Docs / </span>
            <span className="font-semibold">{current?.label ?? "Menu"}</span>
          </span>
          <LineIcon
            name="chevron"
            className="text-muted-foreground transition-transform group-open:rotate-180"
          />
        </summary>
        {/* Covers the page. The height leaves room for this bar and the site header above it. */}
        <div className="absolute inset-x-0 top-full flex max-h-[calc(100dvh-var(--header-height)-3.5rem)] flex-col bg-background">
          <DocsNavLinks
            pathname={pathname}
            onNavigate={() => {
              if (menuRef.current) menuRef.current.open = false;
            }}
          />
        </div>
      </details>
      <div className="hidden min-h-0 flex-1 flex-col md:flex">
        <DocsNavLinks pathname={pathname} />
      </div>
    </nav>
  );
}
