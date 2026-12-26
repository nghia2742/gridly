/*
 * Highlights the code of a demo, so only server components may import this file: Shiki stays
 * out of the browser. A client component takes the files as props and renders `DemoTabsView`.
 */
import type { ReactNode } from "react";
import { CodeLines } from "@/components/docs/code-tokens";
import { DemoTabsView, type DemoCodeFile } from "@/components/docs/demo-tabs-view";
import { highlightLines } from "@/components/docs/highlight";

export interface DemoSource {
  title: string;
  code: string;
}

export function highlightFiles(files: DemoSource[]): DemoCodeFile[] {
  return files.map(({ title, code }) => ({
    title,
    code,
    body: <CodeLines lines={highlightLines(code, title)} />,
  }));
}

/** A live demo with a Code tab: one file as `code` and `title`, or several as `files`. */
export function DemoTabs({
  label,
  code,
  title = "example.tsx",
  files,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
} & (
  | { code: string; title?: string; files?: never }
  | { files: DemoSource[]; code?: never; title?: never }
)) {
  return (
    <DemoTabsView
      label={label}
      files={highlightFiles(files ?? [{ title, code }])}
      {...(className !== undefined ? { className } : {})}
    >
      {children}
    </DemoTabsView>
  );
}
