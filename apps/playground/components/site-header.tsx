"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef } from "react";
import { DocsSearch } from "@/components/docs/docs-search";
import { GitHubLink } from "@/components/github-link";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

const links: Array<{ href: string; label: string; className?: string }> = [
  // On phones the wordmark already links home.
  { href: "/", label: "Overview", className: "hidden sm:flex" },
  { href: "/docs", label: "Docs" },
  { href: "/playground", label: "Playground" },
  // Narrower windows reach it from the Theming page and the footer; the bar has no room.
  { href: "/themes", label: "Themes", className: "hidden lg:flex" },
  // Phones reach it from the version card of the docs menu and from the footer.
  { href: "/changelog", label: "Changelog", className: "hidden sm:flex" },
];

/** `githubStars` comes from the server layout; `null` shows the GitHub link without a count. */
export function SiteHeader({ githubStars = null }: { githubStars?: number | null }) {
  const pathname = usePathname();
  const inDocs = pathname === "/docs" || pathname.startsWith("/docs/");

  const nav = useRef<HTMLElement>(null);

  // One marker slides to the open page. Until it is placed, the link is lit by itself.
  useLayoutEffect(() => {
    const bar = nav.current!;
    const place = () => {
      const on = bar.querySelector<HTMLElement>("[aria-current]");
      const shown = on !== null && on.offsetWidth > 0;
      bar.toggleAttribute("data-marked", shown);
      bar.style.setProperty("--on", shown ? "1" : "0");
      if (!shown) return;
      bar.style.setProperty("--x", `${on.offsetLeft}px`);
      bar.style.setProperty("--w", `${on.offsetWidth}`);
    };
    place();
    if (typeof ResizeObserver === "undefined") return;
    // The font and the window change the widths of the links.
    const sized = new ResizeObserver(place);
    sized.observe(bar);
    bar.querySelectorAll("a").forEach((link) => sized.observe(link));
    return () => sized.disconnect();
  }, [pathname]);

  return (
    // One floating bar for every page, so it does not move between them.
    <header className="site-header fixed inset-x-0 z-40 mx-auto flex items-center gap-1 pr-1.5 pl-3.5 max-[392px]:gap-0 max-[392px]:pl-2.5 sm:pl-4">
      <Link
        href="/"
        className="mr-auto inline-flex items-center gap-2.5 text-2xl leading-none font-bold tracking-[-0.05em] text-foreground max-[392px]:gap-1.5 max-[392px]:text-xl"
      >
        <Logo />
        Gridly
      </Link>
      <DocsSearch />
      <nav
        ref={nav}
        aria-label="Primary"
        className="flex items-center gap-1 text-sm max-[392px]:gap-0"
      >
        {links.map((link) => {
          const active = link.href === "/docs" ? inDocs : pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-9 items-center rounded-lg px-2 font-medium text-foreground max-[392px]:px-1.5 md:px-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                active ? "bg-(--glass-hi)" : "hover:bg-(--glass-lo)",
                link.className,
              )}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
      <GitHubLink stars={githubStars} variant="header" />
      <ThemeToggle />
    </header>
  );
}
