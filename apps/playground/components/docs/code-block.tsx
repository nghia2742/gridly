import { CopyButton } from "@/components/docs/copy-button";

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

export function CodeBlock({ code, title }: { code: string; title: string }) {
  return (
    <figure className="my-3 overflow-hidden rounded-lg bg-foreground text-background">
      <figcaption className="flex items-center justify-between bg-[#17181c] py-1 pr-1 pl-4 text-sm font-medium text-background/75">
        {title}
        <CopyButton text={code} />
      </figcaption>
      <pre
        tabIndex={0}
        aria-label={title}
        className="overflow-x-auto p-4 text-sm leading-relaxed focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-background"
      >
        <code>{highlight(code)}</code>
      </pre>
    </figure>
  );
}
