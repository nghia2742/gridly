"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { docsPages } from "@/components/docs/docs-pages";
import { cn } from "@/lib/utils";

/** Distance from the top of the window at which a section counts as being read. */
const READING_LINE = 140;

/**
 * Where the reading line is now. Near the end of the page it slides down to the bottom of
 * the window, because the last sections cannot scroll up to its usual place.
 */
function readingLine() {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const slide = Math.min(window.innerHeight - READING_LINE, maxScroll);
  if (slide <= 0) return READING_LINE;
  // Zoomed pages stop up to a pixel before the end.
  const remaining = Math.max(0, maxScroll - window.scrollY - 1);
  const slid = Math.max(0, 1 - remaining / slide);
  return READING_LINE + slid * (window.innerHeight - READING_LINE);
}

const sectionsOf = (pathname: string) =>
  docsPages.find((page) => page.href === pathname)?.sections ?? [];

/** Outline of the current page, on screens wide enough for a third column. */
export function DocsToc() {
  const pathname = usePathname();
  const sections = sectionsOf(pathname);
  const [activeId, setActiveId] = useState<string | undefined>(sections[0]?.id);

  const list = useRef<HTMLUListElement>(null);
  // The section a link just jumped to. It may not reach the reading line, or share the
  // window with the next one, so it stays current until the reader scrolls on.
  const target = useRef<string | null>(null);

  useEffect(() => {
    const ids = sectionsOf(pathname).map(({ id }) => id);
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = readingLine();
      const boxes = ids.map((id) => document.getElementById(id)?.getBoundingClientRect());
      const targetIndex = ids.indexOf(target.current ?? "");
      const targetTop = boxes[targetIndex]?.top;
      const jumped = targetTop !== undefined && targetTop >= 0 && targetTop < window.innerHeight;
      const reached = boxes.filter((box) => box !== undefined && box.top <= line).length - 1;
      const index = jumped ? targetIndex : Math.max(0, reached);
      setActiveId(ids[index]);

      // The marker lies along the current link, over all its lines.
      const row = list.current?.children[index];
      if (!(row instanceof HTMLElement)) return;
      list.current?.style.setProperty("--toc-top", `${row.offsetTop}px`);
      list.current?.style.setProperty("--toc-height", `${row.offsetHeight}px`);
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(update);
    };
    const jump = () => {
      target.current = window.location.hash.slice(1);
      schedule();
    };
    const release = () => {
      target.current = null;
    };
    const releaseOn = ["wheel", "touchmove", "keydown", "pointerdown"] as const;
    target.current = window.location.hash.slice(1);
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("hashchange", jump);
    for (const type of releaseOn) window.addEventListener(type, release, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("hashchange", jump);
      for (const type of releaseOn) window.removeEventListener(type, release);
    };
  }, [pathname]);

  if (sections.length === 0) return null;

  return (
    <nav aria-labelledby="docs-toc-title" className="text-sm">
      <p id="docs-toc-title" className="pb-3 font-semibold">
        On this page
      </p>
      <ul
        ref={list}
        // A hairline that fades out at both ends.
        className="relative isolate before:absolute before:inset-y-0 before:left-0 before:-z-20 before:w-px before:bg-linear-to-b before:from-transparent before:via-border before:via-15% before:to-transparent"
      >
        {sections.map((section) => {
          const active = section.id === activeId;
          return (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                onClick={() => {
                  target.current = section.id;
                }}
                aria-current={active ? "location" : undefined}
                // One weight for all: a bolder current link could wrap and move the others.
                className={cn(
                  "block font-medium rounded-sm py-1.5 pl-4 leading-snug transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  active
                    ? "text-link"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {section.title}
              </a>
            </li>
          );
        })}
        {/* Slides to the current link: a rounded line with a soft light beside it. */}
        <li
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 -z-10 h-(--toc-height,0px) w-full translate-y-(--toc-top,0px) rounded-r-lg bg-linear-to-r from-primary/15 to-transparent to-80% transition-[translate,height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] before:absolute before:inset-y-1 before:-left-px before:w-[3px] before:rounded-full before:bg-primary motion-reduce:transition-none"
        />
      </ul>
    </nav>
  );
}
