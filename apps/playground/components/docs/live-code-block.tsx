import { CodeFrame } from "@/components/docs/code-frame";

/** Comments, strings and keywords: enough to scan a short sample. */
const TOKENS =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:[^"\\\n]|\\.)*")|\b(import|from|export|type|interface|const|function|return|true|false|null|typeof)\b/g;

const COLORS = ["text-[#98a1b0]", "text-[#8fdcb4]", "text-[#a9b4ff]"];

function highlight(code: string) {
  const parts = [];
  let end = 0;
  for (const match of code.matchAll(TOKENS)) {
    const color = COLORS[match.slice(1).findIndex((group) => group !== undefined)];
    parts.push(
      code.slice(end, match.index),
      <span key={match.index} className={color}>
        {match[0]}
      </span>,
    );
    end = match.index + match[0].length;
  }
  parts.push(code.slice(end));
  return parts;
}

/**
 * A code sample inside a client component, or one that changes as the reader
 * uses the page. Its small highlighter keeps Shiki out of the browser bundle.
 */
export function LiveCodeBlock({ code, title }: { code: string; title: string }) {
  return (
    <CodeFrame code={code} title={title}>
      <span className="block px-4">{highlight(code)}</span>
    </CodeFrame>
  );
}
