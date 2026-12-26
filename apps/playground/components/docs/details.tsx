"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { LineIcon } from "@/components/line-icon";
import { cn } from "@/lib/utils";

/**
 * A closed note for a rare case. Anything a reader has to know, such as a
 * limit or a way to lose data, stays outside it. A link to its `id` opens it.
 */
export function Details({
  summary,
  children,
  className,
  id,
}: {
  id?: string;
  summary: string;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (id === undefined) return;
    const openWhenLinked = () => {
      if (window.location.hash === `#${id}` && ref.current) ref.current.open = true;
    };
    openWhenLinked();
    window.addEventListener("hashchange", openWhenLinked);
    return () => window.removeEventListener("hashchange", openWhenLinked);
  }, [id]);
  return (
    <details
      ref={ref}
      id={id}
      className={cn("group max-w-[60ch] rounded-lg bg-secondary/60", className)}
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg px-3 py-2 font-semibold hover:bg-secondary focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
        <LineIcon name="chevron" className="-rotate-90 transition-transform group-open:rotate-0" />
        {summary}
      </summary>
      <div className="px-3 pt-1 pb-3 leading-relaxed">{children}</div>
    </details>
  );
}
