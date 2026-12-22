import type { ReactNode } from "react";
import { CopyButton } from "@/components/docs/copy-button";

/** Title bar, copy button and scrolling body shared by every code block. */
export function CodeFrame({
  code,
  title,
  children,
}: {
  /** What the copy button copies. */
  code: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <figure className="my-3 min-w-0 scheme-dark overflow-hidden rounded-lg bg-ink text-paper">
      <figcaption className="flex items-center justify-between bg-ink-raised py-1 pr-1 pl-4 text-sm font-medium text-paper/75">
        {title}
        <CopyButton text={code} />
      </figcaption>
      <pre
        tabIndex={0}
        aria-label={title}
        className="overflow-x-auto py-4 text-sm leading-relaxed focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-paper"
      >
        <code className="block w-max min-w-full">{children}</code>
      </pre>
    </figure>
  );
}
