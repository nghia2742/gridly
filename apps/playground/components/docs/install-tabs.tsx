"use client";

import { useState, type ReactNode } from "react";
import { CopyButton } from "@/components/docs/copy-button";
import { cn } from "@/lib/utils";

interface InstallTab {
  manager: string;
  command: string;
  /** `command`, highlighted. */
  code: ReactNode;
}

/** A button for each package manager above its command. */
export function InstallTabs({ commands }: { commands: InstallTab[] }) {
  const [manager, setManager] = useState(commands[0]!.manager);
  const current = commands.find((entry) => entry.manager === manager)!;

  return (
    <div className="max-w-full min-w-0 scheme-dark overflow-hidden rounded-lg bg-code text-code-foreground">
      <div className="flex items-center justify-between gap-2 bg-code-raised p-1">
        <div role="group" aria-label="Package manager" className="flex">
          {commands.map(({ manager: name }) => (
            <button
              key={name}
              type="button"
              aria-pressed={name === manager}
              onClick={() => setManager(name)}
              className={cn(
                "min-h-9 rounded-sm px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-code-foreground active:translate-y-px",
                name === manager
                  ? "bg-code-foreground/15 text-code-foreground"
                  : "text-code-foreground/80 hover:bg-code-foreground/10 hover:text-code-foreground",
              )}
            >
              {name}
            </button>
          ))}
        </div>
        {/* A new command starts with a fresh "Copy" label. */}
        <CopyButton key={manager} text={current.command} />
      </div>
      <pre
        tabIndex={0}
        aria-label="Install command"
        className="overflow-x-auto px-4 py-3.5 text-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-code-foreground"
      >
        <code>{current.code}</code>
      </pre>
    </div>
  );
}
