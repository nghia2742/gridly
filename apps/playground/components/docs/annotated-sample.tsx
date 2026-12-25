import type { ReactNode } from "react";
import { AnnotatedCode } from "@/components/docs/annotated-code";
import { CodeTokens } from "@/components/docs/code-tokens";
import { highlightLines } from "@/components/docs/highlight";

export interface SampleNote {
  title: string;
  body: ReactNode;
  /** Text in the first line the note is about, or in its first and last line. */
  at: string | [first: string, last: string];
}

/**
 * The lines from the one with `first` to the next one with `last`. Notes find
 * their lines by text, so they follow an edit of the code; a text that is gone
 * fails the build instead of silently losing the highlight.
 */
function linesOf(lines: string[], first: string, last: string): number[] {
  const start = lines.findIndex((line) => line.includes(first));
  if (start === -1) throw new Error(`No line of the sample contains: ${first}`);
  const end = lines.findIndex((line, index) => index >= start && line.includes(last));
  if (end === -1) throw new Error(`No line from "${first}" on contains: ${last}`);
  return Array.from({ length: end - start + 1 }, (_, index) => start + index);
}

/** `AnnotatedCode`, highlighted on the server. Server components only. */
export function AnnotatedSample({
  title,
  code,
  notes,
}: {
  title: string;
  code: string;
  notes: SampleNote[];
}) {
  const lines = code.split("\n");

  return (
    <AnnotatedCode
      title={title}
      code={code}
      lines={highlightLines(code, title).map((tokens, index) => (
        <CodeTokens key={index} tokens={tokens} />
      ))}
      notes={notes.map(({ at, ...note }) => {
        const [first, last] = typeof at === "string" ? [at, at] : at;
        return { ...note, lines: linesOf(lines, first, last) };
      })}
    />
  );
}
