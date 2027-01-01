import type { ReactNode } from "react";
import { DocsFeedback } from "@/components/docs/docs-feedback";
import { DocsFooter } from "@/components/docs/docs-footer";
import { DocsNav } from "@/components/docs/docs-nav";
import { DocsPager } from "@/components/docs/docs-pager";
import { DocsToc } from "@/components/docs/docs-toc";
import { getGitHubStars } from "@/lib/github";
// Imported here, on the server, so only the string reaches the browser.
import { version } from "../../../../packages/react/package.json";

export default async function DocsLayout({ children }: { children: ReactNode }) {
  const githubStars = await getGitHubStars();
  return (
    // Not a grid on small screens: the menu bar could not stick beyond its own row.
    <div className="md:grid md:grid-cols-[248px_minmax(0,1fr)] lg:grid-cols-[272px_minmax(0,1fr)]">
      {/* A panel from the header to the bottom of the window. */}
      <aside className="docs-aside sticky top-0 z-20 md:h-dvh md:self-start">
        <DocsNav version={version} />
      </aside>
      <div className="min-w-0 px-4 pt-8 pb-16 sm:px-8 md:pt-[calc(var(--header-height)+2rem)] lg:px-12">
        {/* A page marked data-docs-wide takes the whole width, without an outline. */}
        <div className="group/docs mx-auto grid max-w-[1120px] gap-12 xl:grid-cols-[minmax(0,1fr)_200px] xl:has-[[data-docs-wide]]:grid-cols-[minmax(0,1fr)]">
          <div className="page-sheet docs-sheet min-w-0">
            {children}
            <DocsPager />
            <DocsFeedback />
          </div>
          <div className="docs-outline hidden group-has-[[data-docs-wide]]/docs:hidden xl:sticky xl:top-30 xl:block xl:self-start">
            <DocsToc />
          </div>
        </div>
        <DocsFooter githubStars={githubStars} />
      </div>
    </div>
  );
}
