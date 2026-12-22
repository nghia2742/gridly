"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { searchDocs } from "@/components/docs/docs-pages";
import { LineIcon } from "@/components/line-icon";
import { Kbd } from "@/components/ui/kbd";
import { cn } from "@/lib/utils";

const focusRing =
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring";

/** Whether a key belongs to something the user types in, or to a grid. */
function ownsKeys(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      target.closest("input, textarea, select, [role='dialog'], .gridly-grid") !== null)
  );
}

/** Docs search of the site header: a short field, or on small screens a button that opens it. */
export function DocsSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const searching = query.trim() !== "";
  const results = searchDocs(query);

  useEffect(() => {
    const openSearch = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.defaultPrevented || ownsKeys(event.target)) return;
      event.preventDefault();
      setOpen(true);
      inputRef.current?.focus();
    };
    document.addEventListener("keydown", openSearch);
    return () => document.removeEventListener("keydown", openSearch);
  }, []);

  useEffect(() => {
    if (!open) return;
    // On small screens the field only exists once it is open.
    inputRef.current?.focus();
    const closeOutside = (event: Event) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
    };
  }, [open]);

  const close = () => {
    setQuery("");
    setOpen(false);
  };

  const cancel = () => {
    close();
    inputRef.current?.blur();
    // Only focusable on small screens, where the field disappears again.
    buttonRef.current?.focus();
  };

  const links = () => Array.from(rootRef.current?.querySelectorAll<HTMLElement>("a") ?? []);

  const handleKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.nativeEvent.isComposing) return;
    const all = links();
    const index = all.indexOf(event.target as HTMLElement);
    if (event.key === "Escape") {
      event.preventDefault();
      if (query === "") {
        cancel();
      } else {
        setQuery("");
        inputRef.current?.focus();
      }
    } else if (event.key === "Enter" && event.target === inputRef.current) {
      all[0]?.click();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      all[index + 1]?.focus();
    } else if (event.key === "ArrowUp" && index !== -1) {
      event.preventDefault();
      (all[index - 1] ?? inputRef.current)?.focus();
    }
  };

  return (
    <div ref={rootRef} role="search" onKeyDown={handleKey} className="md:relative md:mr-2">
      <button
        ref={buttonRef}
        type="button"
        aria-label="Open docs search"
        onClick={() => setOpen(true)}
        className={cn(
          "flex size-9 items-center justify-center rounded-lg transition-colors hover:bg-(--glass-lo) md:hidden",
          focusRing,
        )}
      >
        <LineIcon name="search" />
      </button>
      {/* Open on a small screen, the field takes the place of the bar's content. */}
      <div
        className={cn(
          "items-center md:relative md:flex",
          open ? "absolute inset-0 z-10 flex rounded-xl bg-popover md:bg-transparent" : "hidden",
        )}
      >
        <LineIcon name="search" className="pointer-events-none absolute left-4 md:left-3" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search docs"
          aria-label="Search docs"
          aria-keyshortcuts="/"
          className={cn(
            "h-full w-full rounded-xl bg-transparent pr-3 pl-11 text-base placeholder:text-foreground/75 md:h-9 md:w-38 md:rounded-lg md:bg-(--glass-hi) md:pl-9 md:text-sm md:transition-colors md:focus:bg-popover lg:w-44",
            focusRing,
          )}
        />
        {query === "" ? (
          <Kbd
            aria-hidden="true"
            className="pointer-events-none absolute right-2 hidden border-transparent bg-(--glass-key) text-current md:inline-flex"
          >
            /
          </Kbd>
        ) : null}
        <button
          type="button"
          onClick={cancel}
          className={cn("mr-1.5 h-9 rounded-lg px-3 text-sm font-medium md:hidden", focusRing)}
        >
          Close
        </button>
      </div>
      <p role="status" className="sr-only">
        {searching ? `${results.length} results` : ""}
      </p>
      {open && searching ? (
        <div className="absolute inset-x-0 top-full mt-2 max-h-[min(26rem,calc(100dvh-var(--header-height)-1rem))] overflow-y-auto overscroll-contain rounded-xl bg-popover p-2 shadow-[0_16px_40px_-12px_rgb(11_12_14/35%)] md:right-auto md:w-80">
          {results.length === 0 ? (
            <p className="px-3 py-2 text-sm">No matching pages</p>
          ) : (
            <ul aria-label="Search results">
              {results.map((result) => (
                <li key={result.href}>
                  <Link
                    href={result.href}
                    onClick={close}
                    className={cn(
                      "block rounded-lg px-3 py-2 text-sm leading-snug hover:bg-secondary",
                      focusRing,
                    )}
                  >
                    <span className="block font-medium">{result.title}</span>
                    {result.page ? (
                      <span className="block text-muted-foreground">{result.page}</span>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
