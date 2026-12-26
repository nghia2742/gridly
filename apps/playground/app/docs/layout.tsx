import type { ReactNode } from "react";
import { DocsFeedback } from "@/components/docs/docs-feedback";
import { DocsNav } from "@/components/docs/docs-nav";
import { DocsPager } from "@/components/docs/docs-pager";
import { DocsToc } from "@/components/docs/docs-toc";
// Imported here, on the server, so only the string reaches the browser.
import { version } from "../../../../packages/react/package.json";

export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    // Not a grid on small screens: the menu bar could not stick beyond its own row.
    <div className="md:grid md:grid-cols-[248px_minmax(0,1fr)] lg:grid-cols-[272px_minmax(0,1fr)]">
      {/* From 1912px the floating header starts right of this column, so the menu starts at its top. */}
      <aside className="sticky top-0 z-20 bg-background pt-(--header-height) md:h-dvh md:self-start min-[1912px]:pt-(--header-inset)">
        <DocsNav version={version} />
      </aside>
      <div className="cell-backdrop min-w-0 bg-card px-4 pt-8 pb-16 sm:px-8 md:pt-[calc(var(--header-height)+2rem)] lg:px-12">
        {/* A page marked data-docs-wide takes the whole width, without an outline. */}
        <div className="cell-backdrop-content group/docs mx-auto grid max-w-[1120px] gap-12 xl:grid-cols-[minmax(0,1fr)_200px] xl:has-[[data-docs-wide]]:grid-cols-[minmax(0,1fr)]">
          <div className="min-w-0">
            {children}
            <DocsPager />
            <DocsFeedback />
          </div>
          <div className="hidden group-has-[[data-docs-wide]]/docs:hidden xl:sticky xl:top-30 xl:block xl:self-start">
            <DocsToc />
          </div>
        </div>
      </div>
    </div>
  );
}
