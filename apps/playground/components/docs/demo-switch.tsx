"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** One demo with several examples to choose from. Each brings its own Preview and Code. */
export function DemoSwitch({
  label,
  examples,
}: {
  /** Names the choice for screen readers. */
  label: string;
  examples: Array<{ name: string; demo: ReactNode }>;
}) {
  const [index, setIndex] = useState(0);
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
        {examples.map(({ name }, at) => (
          <button
            key={name}
            type="button"
            aria-pressed={at === index}
            onClick={() => setIndex(at)}
            className={cn(
              "min-h-9 rounded-full border px-3.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:min-h-11",
              at === index
                ? "border-primary bg-primary/10 text-link"
                : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            {name}
          </button>
        ))}
      </div>
      {/* The key gives each example a fresh demo and the Preview tab. */}
      <div key={index} className="min-w-0">
        {examples[index]!.demo}
      </div>
    </div>
  );
}
