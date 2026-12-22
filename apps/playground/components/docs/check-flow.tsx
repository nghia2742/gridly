import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const STEPS: Array<{ title: string; text: string; cell: ReactNode; className?: string }> = [
  {
    title: "Edited",
    text: "The cell is marked as changed.",
    cell: "TEA-900",
  },
  {
    title: "Checking",
    text: "It turns italic until your function answers.",
    cell: "TEA-900",
    className: "italic text-muted-foreground",
  },
  {
    title: "Result",
    text: "Valid, or your message as an error.",
    cell: "TEA-900",
    className: "underline decoration-destructive decoration-wavy underline-offset-4",
  },
];

/** The three states of a cell with a server check. The small cells are only drawings. */
export function CheckFlow() {
  // The wrapper keeps the list out of reach of the docs' styles for prose lists.
  return (
    <div className="my-1">
      <ol aria-label="What happens to a checked cell" className="grid gap-2 sm:grid-cols-3">
        {STEPS.map((step, index) => (
          <li key={step.title} className="flex flex-col gap-2 rounded-lg bg-secondary/60 p-3">
            <span
              aria-hidden="true"
              className={cn(
                "relative border border-border bg-background px-3 py-1.5 font-mono text-sm",
                step.className,
              )}
            >
              {step.cell}
              <span className="absolute top-0 right-0 border-4 border-transparent border-t-primary border-r-primary" />
            </span>
            <p className="text-sm leading-normal">
              <strong className="block">
                <span aria-hidden="true">{index + 1}. </span>
                {step.title}
              </strong>
              {step.text}
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}
