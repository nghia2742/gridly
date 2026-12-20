import type { ReactNode } from "react";
import { DocsNav } from "@/components/docs/docs-nav";

export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto grid w-full max-w-[1400px] gap-2 px-2 pb-2 sm:px-3 sm:pb-3 lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="h-fit rounded-lg bg-card px-4 py-1 lg:sticky lg:top-3 lg:p-5">
        <DocsNav />
      </aside>
      <div className="min-w-0 rounded-lg bg-card px-4 py-6 sm:px-8 sm:py-10">{children}</div>
    </div>
  );
}
