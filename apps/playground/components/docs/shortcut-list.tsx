"use client";

import { Fragment } from "react";
import { useTried } from "@/components/docs/key-practice";
import type { Shortcut } from "@/components/docs/shortcuts";
import { Keys } from "@/components/keys";

export function ShortcutKeys({ keys }: { keys: string[] }) {
  return (
    <span className="flex flex-col items-end gap-1.5 min-[400px]:[&_[data-slot=kbd]]:h-7 min-[400px]:[&_[data-slot=kbd]]:min-w-7 min-[400px]:[&_[data-slot=kbd]]:text-[0.8125rem]">
      {keys.map((combination, index) => (
        <Fragment key={combination}>
          {index > 0 ? <span className="sr-only"> or </span> : null}
          <Keys>{combination}</Keys>
        </Fragment>
      ))}
    </span>
  );
}

/** Shortcuts on one panel: what each does on the left, its keys on the right. */
export function ShortcutList({ title, items }: { title?: string; items: Shortcut[] }) {
  const tried = useTried();
  return (
    <div className="overflow-hidden rounded-lg bg-foreground/5">
      {title ? <h3 className="px-4 pt-3.5 pb-1 text-sm text-muted-foreground">{title}</h3> : null}
      <ul className="divide-y divide-border/70 px-4">
        {items.map(({ id, action, keys, hint }) => (
          <li
            key={id}
            data-tried={tried.has(id) || undefined}
            className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2.5"
          >
            {/* On the narrowest phones, keys that do not fit go under the text. */}
            <span className="min-w-0 flex-[1_1_8rem]">
              <span className="block font-medium">
                {action}
                {tried.has(id) ? (
                  <span className="ml-1.5 text-emerald-700 dark:text-emerald-400">
                    <span aria-hidden="true">✓</span>
                    <span className="sr-only">(tried)</span>
                  </span>
                ) : null}
              </span>
              {hint ? <span className="block text-sm text-muted-foreground">{hint}</span> : null}
            </span>
            <ShortcutKeys keys={keys} />
          </li>
        ))}
      </ul>
    </div>
  );
}
