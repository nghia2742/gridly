import type { ReactNode } from "react";
import { DocsNav } from "@/components/docs/docs-nav";
import { DocsPager } from "@/components/docs/docs-pager";
import { DocsToc } from "@/components/docs/docs-toc";

export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    // Not a grid on small screens: the menu bar could not stick beyond its own row.
    <div className="md:grid md:grid-cols-[248px_minmax(0,1fr)] lg:grid-cols-[272px_minmax(0,1fr)]">
      <aside className="sticky top-0 z-20 bg-background pt-(--header-height) md:h-dvh md:self-start">
        <DocsNav />
      </aside>
      <div className="min-w-0 bg-card px-4 pt-8 pb-16 sm:px-8 md:pt-[calc(var(--header-height)+2rem)] lg:px-12">
        <div className="mx-auto grid max-w-[1120px] gap-12 xl:grid-cols-[minmax(0,1fr)_200px]">
          <div className="min-w-0">
            {children}
            <DocsPager />
          </div>
          <div className="hidden xl:sticky xl:top-30 xl:block xl:self-start">
            <DocsToc />
          </div>
        </div>
      </div>
    </div>
  );
}
