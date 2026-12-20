import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function DocsPage({
  title,
  lead,
  children,
  className,
}: {
  title: string;
  lead: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <article className={cn("docs-prose flex flex-col", className)}>
      <header className="flex flex-col gap-3">
        <h1 className="text-[clamp(2.5rem,5vw,4rem)] leading-[0.95] font-bold tracking-[-0.04em]">
          {title}
        </h1>
        <p className="max-w-[60ch] text-muted-foreground">{lead}</p>
      </header>
      {children}
    </article>
  );
}

export function DocsSection({
  title,
  children,
  id,
}: {
  title: string;
  children: ReactNode;
  id?: string;
}) {
  return (
    <section id={id} className="mt-10 flex flex-col gap-3">
      <h2 className="text-[clamp(1.5rem,2.5vw,2rem)] leading-tight font-semibold tracking-[-0.02em]">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function DemoCaption({ children }: { children: ReactNode }) {
  return <p className="docs-caption text-muted-foreground">{children}</p>;
}
