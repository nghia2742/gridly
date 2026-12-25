"use client";

import { useState } from "react";
import { LiveCodeBlock } from "@/components/docs/live-code-block";
import { cn } from "@/lib/utils";
import type { PlaygroundSettings } from "./settings";
import { setupCode } from "./stackblitz-project";

/** The code of the current settings, one file at a time. */
export function SetupCode({ settings }: { settings: PlaygroundSettings }) {
  const files = setupCode(settings);
  const names = Object.keys(files);
  const [chosen, setChosen] = useState("App.tsx");
  // styles.css goes away with the custom theme.
  const current = names.includes(chosen) ? chosen : "App.tsx";
  return (
    <section aria-label="Code for this setup" className="min-w-0">
      <LiveCodeBlock
        // Each file starts at its top.
        key={current}
        title={current}
        code={files[current] ?? ""}
        className="max-h-[70vh] overflow-y-auto"
        header={
          <div role="group" aria-label="Files" className="-ml-3 flex min-w-0 overflow-x-auto">
            {names.map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={name === current}
                onClick={() => setChosen(name)}
                className={cn(
                  "h-10 shrink-0 cursor-pointer rounded-md px-3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-code-foreground",
                  name === current
                    ? "bg-code text-code-foreground"
                    : "text-code-foreground/70 hover:text-code-foreground",
                )}
              >
                {name}
              </button>
            ))}
          </div>
        }
      />
      <p className="px-2 pb-2 text-sm text-muted-foreground">
        Copy the files into a React app and install <code>@niano/gridly</code> and{" "}
        <code>@niano/gridly-themes</code>. The state inspector is part of this playground, so it is
        not in the code.
      </p>
    </section>
  );
}
