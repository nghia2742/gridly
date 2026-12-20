"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { docsPages } from "@/components/docs/docs-pages";
import { cn } from "@/lib/utils";

/** Distance from the top of the window at which a section counts as being read. */
const READING_LINE = 140;

const sectionsOf = (pathname: string) =>
  docsPages.find((page) => page.href === pathname)?.sections ?? [];

/** Outline of the current page, on screens wide enough for a third column. */
export function DocsToc() {
  const pathname = usePathname();
  const sections = sectionsOf(pathname);
  const [activeId, setActiveId] = useState<string | undefined>(sections[0]?.id);

  useEffect(() => {
    const ids = sectionsOf(pathname).map(({ id }) => id);
    let frame = 0;
    const update = () => {
      frame = 0;
      const reached = ids.filter((id) => {
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        return top !== undefined && top <= READING_LINE;
      });
      setActiveId(reached.at(-1) ?? ids[0]);
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [pathname]);

  if (sections.length === 0) return null;

  return (
    <nav aria-labelledby="docs-toc-title" className="text-sm">
      <p id="docs-toc-title" className="pb-2 font-semibold">
        On this page
      </p>
      <ul>
        {sections.map((section) => {
          const active = section.id === activeId;
          return (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                aria-current={active ? "location" : undefined}
                className={cn(
                  "block rounded-sm py-1.5 leading-snug transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  active
                    ? "font-semibold text-primary"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {section.title}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
