import { CodeFrame } from "@/components/docs/code-frame";
import { CodeLines } from "@/components/docs/code-tokens";
import { highlightLines } from "@/components/docs/highlight";

/** A code sample, highlighted on the server. A sample that changes in the browser uses `LiveCodeBlock`. */
export function CodeBlock({ code, title }: { code: string; title: string }) {
  return (
    <CodeFrame code={code} title={title}>
      <span className="block px-4">
        <CodeLines lines={highlightLines(code, title)} />
      </span>
    </CodeFrame>
  );
}
