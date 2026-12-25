"use client";

import { useState, type ReactNode } from "react";
import { CodeFrame } from "@/components/docs/code-frame";
import { cn } from "@/lib/utils";

export interface CodeNote {
  title: string;
  body: ReactNode;
  /** Zero-based lines the note is about. The first one carries its number. */
  lines: number[];
}

/** A code sample beside numbered notes. Choosing a note lights up its lines. */
export function AnnotatedCode({
  code,
  title,
  lines,
  notes,
}: {
  code: string;
  title: string;
  /** The highlighted lines of `code`, rendered on the server. */
  lines: ReactNode[];
  notes: CodeNote[];
}) {
  const [current, setCurrent] = useState(0);
  const lit = notes[current]?.lines ?? [];

  return (
    <div className="@container">
      <div className="grid items-start gap-x-5 @3xl:grid-cols-[minmax(0,1fr)_232px]">
        <CodeFrame code={code} title={title}>
          {lines.map((line, index) => {
            const note = notes.findIndex((entry) => entry.lines[0] === index);
            return (
              <span
                key={index}
                data-lit={lit.includes(index) || undefined}
                className="flex min-h-[1lh] pr-4 transition-colors data-lit:bg-code-lit data-lit:shadow-[inset_3px_0_0_var(--code-mark)]"
              >
                {/* Generated text: the numbers are not part of the code. */}
                <span
                  aria-hidden="true"
                  data-number={note === -1 ? undefined : note + 1}
                  className="w-9 shrink-0 text-center text-xs leading-[inherit] text-code-number select-none before:content-[attr(data-number)]"
                />
                <span>{line}</span>
                {index < lines.length - 1 ? "\n" : null}
              </span>
            );
          })}
        </CodeFrame>
        <ol className="my-3 flex flex-col gap-1">
          {notes.map((note, index) => (
            <li key={note.title}>
              <button
                type="button"
                aria-pressed={index === current}
                onClick={() => setCurrent(index)}
                className={cn(
                  "grid w-full grid-cols-[1.25rem_minmax(0,1fr)] rounded-md px-3 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                  index === current ? "bg-primary/10" : "hover:bg-secondary",
                )}
              >
                <span className="font-mono text-sm leading-6 text-link">{index + 1}</span>
                <span className="min-w-0">
                  <span className="block leading-6 font-semibold">{note.title}</span>
                  <span className="block text-sm leading-normal text-muted-foreground">
                    {note.body}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
