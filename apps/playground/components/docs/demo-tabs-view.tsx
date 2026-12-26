"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { CodeBody } from "@/components/docs/code-frame";
import { CopyButton } from "@/components/docs/copy-button";
import { cn } from "@/lib/utils";

export interface DemoCodeFile {
  title: string;
  /** What the copy button copies. */
  code: string;
  /** `code`, highlighted on the server. */
  body: ReactNode;
}

const TABS = ["Preview", "Code"] as const;

/**
 * A live demo and its code in one frame. Both panels stay mounted, so what the reader did in
 * the demo is still there after a look at the code. Server pages use `DemoTabs`.
 */
export function DemoTabsView({
  label,
  files,
  className,
  children,
}: {
  /** Names the tabs for screen readers. */
  label: string;
  files: DemoCodeFile[];
  className?: string;
  children: ReactNode;
}) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Preview");
  const [index, setIndex] = useState(0);
  const id = useId();
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  const file = files[index]!;

  const handleKey = (event: KeyboardEvent, at: number) => {
    const last = TABS.length - 1;
    const next = {
      ArrowLeft: at === 0 ? last : at - 1,
      ArrowRight: at === last ? 0 : at + 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setTab(TABS[next]!);
    buttons.current[next]?.focus();
  };

  return (
    <div className={cn("relative my-2 min-w-0 overflow-clip rounded-xl border border-border", className)}>
      <div className="flex items-center justify-between gap-2 border-b border-border bg-secondary p-1.5">
        <div role="tablist" aria-label={label} className="flex gap-0.5">
          {TABS.map((name, at) => (
            <button
              key={name}
              ref={(node) => {
                buttons.current[at] = node;
              }}
              type="button"
              role="tab"
              id={`${id}-${name}-tab`}
              aria-selected={name === tab}
              aria-controls={`${id}-${name}`}
              tabIndex={name === tab ? 0 : -1}
              onClick={() => setTab(name)}
              onKeyDown={(event) => handleKey(event, at)}
              className={cn(
                "min-h-9 min-w-11 rounded-lg px-3.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring pointer-coarse:min-h-11",
                name === tab
                  ? "bg-background text-foreground shadow-sm dark:bg-foreground/12"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {name}
            </button>
          ))}
        </div>
        {/* Another file starts with a fresh label. */}
        <CopyButton
          key={index}
          text={file.code}
          label="Copy code"
          className="min-w-11 text-muted-foreground hover:bg-background hover:text-foreground focus-visible:outline-ring pointer-coarse:min-h-11 dark:hover:bg-foreground/12"
        />
      </div>
      <div
        role="tabpanel"
        id={`${id}-Preview`}
        aria-labelledby={`${id}-Preview-tab`}
        // Not `hidden`: without a box, the browser drops the scroll position of the grid and the
        // grid measures nothing. Out of the flow and invisible, it keeps both.
        inert={tab !== "Preview"}
        className={cn(
          "min-w-0 p-3 sm:p-4",
          tab !== "Preview" && "invisible absolute inset-x-0 top-0 -z-10",
        )}
      >
        {children}
      </div>
      <div
        role="tabpanel"
        id={`${id}-Code`}
        aria-labelledby={`${id}-Code-tab`}
        hidden={tab !== "Code"}
        className="min-w-0 scheme-dark bg-code text-code-foreground"
      >
        {files.length > 1 ? (
          <div role="group" aria-label="File" className="flex flex-wrap bg-code-raised p-1">
            {files.map(({ title }, at) => (
              <button
                key={title}
                type="button"
                aria-pressed={at === index}
                onClick={() => setIndex(at)}
                className={cn(
                  "min-h-9 rounded-sm px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-code-foreground pointer-coarse:min-h-11",
                  at === index
                    ? "bg-code-foreground/15 text-code-foreground"
                    : "text-code-foreground/80 hover:bg-code-foreground/10 hover:text-code-foreground",
                )}
              >
                {title}
              </button>
            ))}
          </div>
        ) : (
          <p className="bg-code-raised px-4 py-2 text-sm font-medium text-code-foreground/80">
            {file.title}
          </p>
        )}
        <CodeBody label={file.title}>
          <span className="block px-4">{file.body}</span>
        </CodeBody>
      </div>
    </div>
  );
}
