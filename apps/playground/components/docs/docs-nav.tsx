"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import { docsGroups, docsPages } from "@/components/docs/docs-pages";
import { LineIcon } from "@/components/line-icon";

/** Heights in rem, so the menu grows with the reader's text size. globals.css uses the same. */
const TITLE = 2;
const GAP = 1;
const ROW = 2.25;
const PHONE_ROW = 2.75;

const at = (rem: number) => `translateY(${rem}rem)`;

/**
 * Every group as a title with its pages under it, always in view. Rows have known heights, so
 * the mark of the open page and the one under the pointer move as layers, without laying out.
 */
function Tree({
  pathname,
  version,
  row,
  onNavigate = () => {},
}: {
  pathname: string;
  version: string;
  row: number;
  onNavigate?: () => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const id = useId();
  const tops = new Map<string, number>();
  let y = 0;
  for (const group of docsGroups) {
    y += TITLE;
    for (const page of group.pages) {
      tops.set(page.href, y);
      y += row;
    }
    y += GAP;
  }
  const current = tops.get(pathname);

  // The open page stays in view, also when it was opened from a link in the text.
  useLayoutEffect(() => {
    const list = scroller.current;
    if (!list || current === undefined) return;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const top = current * rem;
    if (top < list.scrollTop + 8 || top + row * rem > list.scrollTop + list.clientHeight - 40) {
      list.scrollTop = top - list.clientHeight / 3;
    }
  }, [current, row]);

  const [over, setOver] = useState<{ y: number; jump: boolean } | null>(null);
  const keys = (event: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step) return;
    const links = [...scroller.current!.querySelectorAll<HTMLElement>("a")];
    const next = links[links.indexOf(document.activeElement as HTMLElement) + step];
    if (next) {
      event.preventDefault();
      next.focus();
    }
  };

  return (
    <div className="menu-panel">
      <Link href="/changelog" onClick={onNavigate} className="version-card cell-corner menu-version">
        <i aria-hidden="true" className="menu-shine" />
        <span className="block font-semibold">Gridly {version}</span>
        <span className="mt-0.5 block text-sm">
          What&apos;s new <span aria-hidden="true">→</span>
        </span>
      </Link>
      <div
        className="menu"
        style={{ "--row": `${row}rem` } as CSSProperties}
        ref={scroller}
        onKeyDown={keys}
      >
        <div className="menu-in" onMouseLeave={() => setOver(null)}>
          <i
            className="menu-over"
            data-on={over ? "" : undefined}
            data-jump={over?.jump || undefined}
            style={{ transform: at(over?.y ?? 0) }}
          />
          {current === undefined ? null : (
            <i className="menu-cursor" style={{ transform: at(current) }} />
          )}
          {docsGroups.map((group, index) => (
            <div key={group.title} className="menu-group">
              <p id={`${id}-${index}`} className="menu-title">
                {group.title}
              </p>
              <ul aria-labelledby={`${id}-${index}`}>
                {group.pages.map((page) => (
                  <li key={page.href}>
                    <Link
                      className="menu-item"
                      href={page.href}
                      aria-current={page.href === pathname ? "page" : undefined}
                      onClick={onNavigate}
                      onMouseEnter={() =>
                        setOver((was) => ({ y: tops.get(page.href)!, jump: was === null }))
                      }
                    >
                      <LineIcon name={page.icon} />
                      {page.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Left column from 768px; below that a bar that opens the same links as a bottom sheet. */
export function DocsNav({ version }: { version: string }) {
  const pathname = usePathname();
  const [sheet, setSheet] = useState(false);
  const [arrivedAt, setArrivedAt] = useState(pathname);
  if (arrivedAt !== pathname) {
    setArrivedAt(pathname);
    setSheet(false);
  }
  const page = docsPages.find((entry) => entry.href === pathname);
  const group = docsGroups.find((entry) => entry.pages.some((p) => p.href === pathname));

  useEffect(() => {
    if (!sheet) return;
    const close = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") setSheet(false);
    };
    addEventListener("keydown", close);
    return () => removeEventListener("keydown", close);
  }, [sheet]);

  return (
    <nav aria-label="Documentation" className="md:h-full">
      <div className="md:hidden">
        <button
          type="button"
          className="bar-now"
          aria-expanded={sheet}
          onClick={() => setSheet(!sheet)}
        >
          <LineIcon name={page?.icon ?? "book"} />
          <span>
            {group?.title ?? "Docs"} / <b>{page?.label ?? "Menu"}</b>
          </span>
          <LineIcon name="chevron" className="menu-chevron" />
        </button>
        <div
          className="sheet-back"
          data-open={sheet || undefined}
          onClick={() => setSheet(false)}
        />
        <div className="docs-sheet-menu" data-open={sheet || undefined} inert={!sheet}>
          <div className="sheet-top">
            <b>Documentation</b>
            <button type="button" onClick={() => setSheet(false)}>
              Close
            </button>
          </div>
          <Tree
            pathname={pathname}
            version={version}
            row={PHONE_ROW}
            onNavigate={() => setSheet(false)}
          />
        </div>
      </div>
      <div className="hidden h-full md:block">
        <Tree pathname={pathname} version={version} row={ROW} />
      </div>
    </nav>
  );
}
