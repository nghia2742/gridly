"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LineIcon, type LineIconName } from "@/components/line-icon";
import { cn } from "@/lib/utils";

const groups: Array<{
  title: string;
  links: Array<{ href: string; label: string; icon: LineIconName }>;
}> = [
  {
    title: "Start",
    links: [{ icon: "book", href: "/docs", label: "Getting started" }],
  },
  {
    title: "Features",
    links: [
      { icon: "edit", href: "/docs/editing", label: "Editing & validation" },
      { icon: "select", href: "/docs/selection-clipboard", label: "Selection & clipboard" },
      { icon: "sort", href: "/docs/sorting-filtering", label: "Sorting & filtering" },
      { icon: "custom", href: "/docs/custom-cells", label: "Custom cells & editors" },
      { icon: "state", href: "/docs/controlled-state", label: "Controlled state" },
      { icon: "download", href: "/docs/csv", label: "CSV import & export" },
      { icon: "theme", href: "/docs/theming", label: "Theming" },
    ],
  },
  {
    title: "Reference",
    links: [{ icon: "code", href: "/docs/api", label: "API reference" }],
  },
];

function DocsNavLinks({ pathname }: { pathname: string }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-1">
        {groups.map((group) => (
          <div key={group.title} className="flex flex-col gap-2">
            <p className="text-sm font-semibold text-foreground">{group.title}</p>
            <ul className="flex flex-col gap-1">
              {group.links.map((link) => {
                const active = pathname === link.href;
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm leading-snug transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                        active
                          ? "bg-primary font-semibold text-primary-foreground"
                          : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                      )}
                    >
                      <LineIcon name={link.icon} />
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
    </div>
  );
}

export function DocsNav() {
  const pathname = usePathname();
  const current = groups.flatMap((group) => group.links).find((link) => link.href === pathname);

  return (
    <nav aria-label="Documentation">
      {/* Small screens: collapsed so the page title stays in the first view; the key closes it on navigation. */}
      <details key={pathname} className="group lg:hidden">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
          <span className="text-sm">
            <span className="text-muted-foreground">Documentation / </span>
            <span className="font-semibold">{current?.label ?? "Menu"}</span>
          </span>
          <span
            aria-hidden="true"
            className="text-2xl leading-none text-muted-foreground transition-transform group-open:rotate-45"
          >
            +
          </span>
        </summary>
        <div className="pt-4 pb-2">
          <DocsNavLinks pathname={pathname} />
        </div>
      </details>
      <div className="hidden flex-col gap-6 lg:flex">
        <p className="text-xl font-bold tracking-[-0.03em]">Documentation</p>
        <DocsNavLinks pathname={pathname} />
      </div>
    </nav>
  );
}
