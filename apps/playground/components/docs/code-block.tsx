import { Fragment } from "react";
import { CodeFrame } from "@/components/docs/code-frame";
import { highlightLines, type CodeToken } from "@/components/docs/highlight";

export function CodeTokens({ tokens }: { tokens: CodeToken[] }) {
  return tokens.map(({ content, color }, index) => (
    <span key={index} style={{ color }}>
      {content}
    </span>
  ));
}

/** A code sample, highlighted on the server. In a client component use `LiveCodeBlock`. */
export function CodeBlock({ code, title }: { code: string; title: string }) {
  return (
    <CodeFrame code={code} title={title}>
      <span className="block px-4">
        {highlightLines(code, title).map((tokens, index) => (
          <Fragment key={index}>
            {index > 0 ? "\n" : null}
            <CodeTokens tokens={tokens} />
          </Fragment>
        ))}
      </span>
    </CodeFrame>
  );
}
