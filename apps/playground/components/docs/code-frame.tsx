import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { CopyButton } from "@/components/docs/copy-button";

/** The scrolling, focusable area that holds a sample. */
export function CodeBody({
  label,
  className,
  children,
}: {
  label: string;
  className?: string | undefined;
  children: ReactNode;
}) {
  return (
    <pre
      tabIndex={0}
      aria-label={label}
      className={cn(
        "overflow-x-auto py-4 text-sm leading-relaxed focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-code-foreground",
        className,
      )}
    >
      <code className="block w-max min-w-full">{children}</code>
    </pre>
  );
}

/** Title bar, copy button and scrolling body shared by every code block. */
export function CodeFrame({
  code,
  title,
  header,
  className,
  children,
}: {
  /** What the copy button copies. */
  code: string;
  title: string;
  /** In place of the title in the bar, such as tabs. */
  header?: ReactNode;
  /** For the scrolling body. */
  className?: string;
  children: ReactNode;
}) {
  return (
    <figure className="my-3 min-w-0 scheme-dark overflow-hidden rounded-lg bg-code text-code-foreground">
      <figcaption className="flex items-center justify-between bg-code-raised py-1 pr-1 pl-4 text-sm font-medium text-code-foreground/80">
        {header ?? title}
        <CopyButton text={code} />
      </figcaption>
      <CodeBody label={title} className={className}>
        {children}
      </CodeBody>
    </figure>
  );
}
