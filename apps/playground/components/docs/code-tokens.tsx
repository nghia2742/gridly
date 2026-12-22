import { Fragment } from "react";
import type { CodeToken } from "@/components/docs/highlight";

/** One highlighted line. */
export function CodeTokens({ tokens }: { tokens: CodeToken[] }) {
  return tokens.map(({ content, color }, index) => (
    <span key={index} style={{ color }}>
      {content}
    </span>
  ));
}

/** The highlighted lines of a sample. */
export function CodeLines({ lines }: { lines: CodeToken[][] }) {
  return lines.map((tokens, index) => (
    <Fragment key={index}>
      {index > 0 ? "\n" : null}
      <CodeTokens tokens={tokens} />
    </Fragment>
  ));
}
