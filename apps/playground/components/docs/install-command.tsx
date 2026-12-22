"use client";

import { useState } from "react";
import { CopyButton } from "@/components/docs/copy-button";
import { cn } from "@/lib/utils";

const COMMANDS = {
  npm: "npm install",
  pnpm: "pnpm add",
  yarn: "yarn add",
  bun: "bun add",
};

type PackageManager = keyof typeof COMMANDS;

/** The install command for the reader's package manager. */
export function InstallCommand() {
  const [manager, setManager] = useState<PackageManager>("npm");
  const command = `${COMMANDS[manager]} @niano/gridly @niano/gridly-themes`;

  return (
    <div className="max-w-full min-w-0 scheme-dark overflow-hidden rounded-lg bg-ink text-paper">
      <div className="flex items-center justify-between gap-2 bg-ink-raised p-1">
        <div role="group" aria-label="Package manager" className="flex">
          {(Object.keys(COMMANDS) as PackageManager[]).map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={name === manager}
              onClick={() => setManager(name)}
              className={cn(
                "min-h-9 rounded-sm px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-paper active:translate-y-px",
                name === manager
                  ? "bg-paper/15 text-paper"
                  : "text-paper/75 hover:bg-paper/10 hover:text-paper",
              )}
            >
              {name}
            </button>
          ))}
        </div>
        {/* A new command starts with a fresh "Copy" label. */}
        <CopyButton key={manager} text={command} />
      </div>
      <pre
        tabIndex={0}
        aria-label="Install command"
        className="overflow-x-auto px-4 py-3.5 text-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-paper"
      >
        <code>{command}</code>
      </pre>
    </div>
  );
}
