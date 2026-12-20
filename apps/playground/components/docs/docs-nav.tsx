"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const groups = [
  {
    title: "Start",
    links: [{ href: "/docs", label: "Getting started" }],
  },
  {
    title: "Features",
    links: [
      { href: "/docs/editing", label: "Editing & validation" },
      { href: "/docs/selection-clipboard", label: "Selection & clipboard" },
      { href: "/docs/sorting-filtering", label: "Sorting & filtering" },
      { href: "/docs/custom-cells", label: "Custom cells & editors" },
      { href: "/docs/controlled-state", label: "Controlled state" },
      { href: "/docs/csv", label: "CSV import & export" },
      { href: "/docs/theming", label: "Theming" },
    ],
  },
  {
    title: "Reference",
    links: [{ href: "/docs/api", label: "API reference" }],
  },
];

export function DocsNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Documentation" className="flex flex-col gap-6">
      <p className="text-xl font-bold tracking-[-0.03em]">Documentation</p>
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
                        "block rounded-md px-2 py-1.5 text-sm leading-snug transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                        active
                          ? "bg-primary font-semibold text-primary-foreground"
                          : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                      )}
                    >
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  );
}
