"use client";

import { useEffect, useMemo, useState } from "react";
import { CodeFrame } from "@/components/docs/code-frame";
import { CodeLines } from "@/components/docs/code-tokens";
import type { highlightLines } from "@/components/docs/highlight";

/**
 * A code sample that changes as the reader uses the page. Shiki is loaded once one is on the
 * page; the plain text shows until then, in the same space.
 */
export function LiveCodeBlock({ code, title }: { code: string; title: string }) {
  const [highlight, setHighlight] = useState<typeof highlightLines | null>(null);

  useEffect(() => {
    let gone = false;
    import("@/components/docs/highlight").then(
      (module) => {
        if (!gone) setHighlight(() => module.highlightLines);
      },
      // The sample stays readable without colours.
      () => {},
    );
    return () => {
      gone = true;
    };
  }, []);

  // Highlighted while rendering, so the colours never belong to an earlier `code`.
  const lines = useMemo(() => highlight?.(code, title), [highlight, code, title]);

  return (
    <CodeFrame code={code} title={title}>
      <span className="block px-4">{lines ? <CodeLines lines={lines} /> : code}</span>
    </CodeFrame>
  );
}
