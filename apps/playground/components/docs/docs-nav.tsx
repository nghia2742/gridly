"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { docsGroups, docsPages, type DocsPageEntry } from "@/components/docs/docs-pages";
import { LineIcon } from "@/components/line-icon";
import { cn } from "@/lib/utils";

const focusRing =
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring";

/** Where the groups the reader opened or closed are remembered. */
const STORAGE_KEY = "gridly-docs-nav";

/** Only a group with several pages has a heading that opens and closes it. */
const collapsible = docsGroups.filter((group) => group.pages.length > 1);

/** Group title to whether the reader left it open. */
type Choices = Record<string, boolean>;

function readChoices(): Choices {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
    return typeof stored === "object" && stored !== null ? (stored as Choices) : {};
  } catch {
    // Storage can be blocked, or hold something else.
    return {};
  }
}

/** Which groups are open: the reader's choices, and always the current page's one on arrival. */
function useOpenGroups(pathname: string) {
  const current = docsGroups.find((group) => group.pages.some((page) => page.href === pathname));
  const [choices, setChoices] = useState<Choices>({});
  const [closedCurrent, setClosedCurrent] = useState(false);
  const [arrivedAt, setArrivedAt] = useState(pathname);
  if (arrivedAt !== pathname) {
    setArrivedAt(pathname);
    setClosedCurrent(false);
  }

  // Read after mount: the server does not know them.
  useEffect(() => setChoices(readChoices()), []);

  const isOpen = (title: string) =>
    title === current?.title ? !closedCurrent : choices[title] === true;

  const setOpen = (titles: string[], open: boolean) => {
    const next = { ...choices, ...Object.fromEntries(titles.map((title) => [title, open])) };
    setChoices(next);
    if (current && titles.includes(current.title)) setClosedCurrent(!open);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Not remembered; the menu still works.
    }
  };

  return { isOpen, setOpen };
}

interface DocsNavLinksProps {
  pathname: string;
  version: string;
  groups: ReturnType<typeof useOpenGroups>;
  onNavigate?: () => void;
}

function DocsNavLinks({ pathname, version, groups, onNavigate }: DocsNavLinksProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const allOpen = collapsible.every((group) => groups.isOpen(group.title));

  // In a short window the current page can sit below the fold of the sidebar.
  useEffect(() => {
    const list = listRef.current;
    const current = list?.querySelector("[aria-current='page']");
    if (!list || !current) return;
    const overflow = current.getBoundingClientRect().bottom - list.getBoundingClientRect().bottom;
    if (overflow > 0) list.scrollTop += overflow + 16;
  }, [pathname]);

  const pageLink = (page: DocsPageEntry) => {
    const active = pathname === page.href;
    return (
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
    );
  };

  return (
    <div
      ref={listRef}
      className="flex min-h-0 flex-1 flex-col gap-1 docs-nav-scroll overflow-y-auto overscroll-contain px-3 pt-3 pb-6 md:pt-5 min-[1912px]:pt-0!"
    >
      <Link
        href="/changelog"
        onClick={() => onNavigate?.()}
        className={cn(
          "version-card cell-corner mb-2 block shrink-0 rounded-xl px-4 py-3.5 transition-[filter] hover:brightness-115 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        )}
      >
        <span className="block font-semibold">Gridly {version}</span>
        <span className="mt-0.5 block text-sm">
          What&apos;s new <span aria-hidden="true">→</span>
        </span>
      </Link>
      {docsGroups.map((group, index) => {
        if (group.pages.length === 1) {
          return <div key={group.title}>{pageLink(group.pages[0]!)}</div>;
        }
        const open = groups.isOpen(group.title);
        const listId = `${id}-${index}`;
        return (
          <div key={group.title}>
            <button
              type="button"
              aria-expanded={open}
              aria-controls={listId}
              onClick={() => groups.setOpen([group.title], !open)}
              className={cn(
                "flex min-h-11 w-full items-center justify-between gap-2 rounded-md px-3 text-left text-sm font-semibold transition-colors hover:bg-secondary md:min-h-9",
                focusRing,
              )}
            >
              {group.title}
              <span className="flex items-center gap-1 font-normal text-muted-foreground">
                {open ? null : (
                  <>
                    <span aria-hidden="true">{group.pages.length}</span>
                    <span className="sr-only">, {group.pages.length} pages</span>
                  </>
                )}
                <LineIcon
                  name="chevron"
                  className={cn(
                    "transition-transform motion-reduce:transition-none",
                    !open && "-rotate-90",
                  )}
                />
              </span>
            </button>
            {/* A closed list has no height, and `inert` keeps its links out of reach. */}
            <div
              id={listId}
              inert={!open}
              className={cn(
                "grid transition-[grid-template-rows,visibility] duration-200 motion-reduce:transition-none",
                open ? "grid-rows-[1fr]" : "invisible grid-rows-[0fr]",
              )}
            >
              {/* The padding keeps the current page's handle inside the clipped box. */}
              <div className="-mx-1 min-h-0 overflow-hidden">
                <ul className="px-1 pb-1">
                  {group.pages.map((page) => (
                    <li key={page.href}>{pageLink(page)}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        );
      })}
      <div className="mt-2 border-t border-border pt-2">
        <button
          type="button"
          onClick={() =>
            groups.setOpen(
              collapsible.map((group) => group.title),
              !allOpen,
            )
          }
          className={cn(
            "min-h-11 rounded-md px-3 text-sm font-medium text-link hover:underline md:min-h-9",
            focusRing,
          )}
        >
          {allOpen ? "Collapse all" : "Expand all"}
        </button>
      </div>
    </div>
  );
}

/** Left column from 768px; below that a bar that opens the same links. */
export function DocsNav({ version }: { version: string }) {
  const pathname = usePathname();
  const menuRef = useRef<HTMLDetailsElement>(null);
  const groups = useOpenGroups(pathname);
  const current = docsPages.find((page) => page.href === pathname);
  const links = { pathname, version, groups };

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
            {...links}
            onNavigate={() => {
              if (menuRef.current) menuRef.current.open = false;
            }}
          />
        </div>
      </details>
      <div className="hidden min-h-0 flex-1 flex-col md:flex">
        <DocsNavLinks {...links} />
      </div>
    </nav>
  );
}
