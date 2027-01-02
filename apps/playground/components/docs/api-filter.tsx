"use client";

import { useEffect, useRef, useState } from "react";

/** The text of a row or type without its links, so "guide" does not match every row. */
function textOf(item: Element) {
  const links = item.querySelector(".api-links")?.textContent ?? "";
  return (item.textContent ?? "").replace(links, "").toLowerCase();
}

/** Hides what does not match in the sections beside it, and returns the number of matches. */
function filterSections(page: Element, query: string): number {
  let matches = 0;
  for (const section of page.querySelectorAll<HTMLElement>(":scope > section")) {
    let found = 0;
    for (const item of section.querySelectorAll<HTMLElement>("tbody tr, [data-filter-item]")) {
      item.hidden = !textOf(item).includes(query);
      if (!item.hidden) found++;
    }
    for (const table of section.querySelectorAll<HTMLElement>(".table-scroll")) {
      table.hidden = query !== "" && !table.querySelector("tbody tr:not([hidden])");
    }
    section.hidden = query !== "" && found === 0;
    matches += found;
  }
  return matches;
}

export function ApiFilter() {
  const root = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState(0);

  const apply = (next: string) => {
    setQuery(next);
    const page = root.current?.parentElement;
    if (page) setMatches(filterSections(page, next.trim().toLowerCase()));
  };

  // A link to a section or a row must not lead to something hidden.
  useEffect(() => {
    const clear = () => {
      setQuery("");
      const page = root.current?.parentElement;
      if (!page) return;
      filterSections(page, "");
      document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
    };
    window.addEventListener("hashchange", clear);
    return () => window.removeEventListener("hashchange", clear);
  }, []);

  const shown = query.trim();
  return (
    <div ref={root} className="mt-8 flex flex-col gap-2">
      <input
        type="search"
        aria-label="Filter the API"
        placeholder="Filter props, types and classes"
        className="h-11 w-full rounded-[10px] border bg-card px-3.5"
        value={query}
        onChange={(event) => apply(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") apply("");
        }}
      />
      <p role="status" className="docs-caption text-muted-foreground">
        {shown === ""
          ? "Press / to search the docs, or type here to narrow this page."
          : `${matches === 0 ? "Nothing matches" : `${matches} ${matches === 1 ? "match" : "matches"} for`} “${shown}”. Press Escape to clear.`}
      </p>
    </div>
  );
}
