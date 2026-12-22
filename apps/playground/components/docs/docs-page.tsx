import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type DocsPageProps = { children: ReactNode; className?: string } & (
  | { title: string; lead: ReactNode; header?: never }
  /** Replaces the title and lead; it has to contain the page's `h1`. */
  | { header: ReactNode; title?: never; lead?: never }
);

export function DocsPage({ title, lead, header, children, className }: DocsPageProps) {
  return (
    <article className={cn("docs-prose flex flex-col", className)}>
      {header ?? (
        <header className="flex flex-col gap-3">
          <h1 className="text-[clamp(2.25rem,4vw,3rem)] leading-none font-bold tracking-[-0.04em]">
            {title}
          </h1>
          <p className="max-w-[60ch] text-muted-foreground">{lead}</p>
        </header>
      )}
      {children}
    </article>
  );
}

/** Anchor made from a section title, as listed in docs-pages.ts. */
function slug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function DocsSection({
  title,
  children,
  id,
}: {
  title: string;
  children: ReactNode;
  /** Defaults to an anchor made from the title. */
  id?: string;
}) {
  return (
    <section id={id ?? slug(title)} className="mt-12 flex flex-col gap-3">
      <h2 className="text-2xl leading-tight font-semibold tracking-[-0.02em]">{title}</h2>
      {children}
    </section>
  );
}

export function DemoCaption({ children }: { children: ReactNode }) {
  return <p className="docs-caption text-muted-foreground">{children}</p>;
}

/** A key, or a combination such as "Ctrl/Cmd + C". */
export function Keys({ children }: { children: string }) {
  return (
    <span className="whitespace-nowrap">
      {children.split(" + ").map((key, index) => (
        <Fragment key={key}>
          {index > 0 ? " + " : null}
          <kbd>{key}</kbd>
        </Fragment>
      ))}
    </span>
  );
}

/** The column name before a cell of a `table-stack` table, on phones where the header row is not shown. */
export function StackLabel({ children }: { children: ReactNode }) {
  return (
    <span aria-hidden="true" className="text-muted-foreground sm:hidden">
      {children}:{" "}
    </span>
  );
}

/** Two columns: a key or a term, and what it does. */
export function DocsTable({
  head,
  rows,
}: {
  head: [string, string];
  rows: ReadonlyArray<readonly [ReactNode, ReactNode]>;
}) {
  return (
    <div className="table-scroll table-stack">
      <table>
        <thead>
          <tr>
            <th className="sm:w-2/5">{head[0]}</th>
            <th>{head[1]}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([term, description], index) => (
            <tr key={index}>
              <td>{term}</td>
              <td>{description}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
