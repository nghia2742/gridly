import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface Picture {
  /** Two to four words. */
  title: ReactNode;
  /** About a dozen words. With the title it says all that the drawing shows. */
  caption: ReactNode;
  /** A drawing; hidden from assistive technology. */
  art: ReactNode;
  /** Takes a whole row. */
  wide?: boolean;
}

/** Figures in up to three columns: a drawing, a title and a short caption. */
export function PictureList({
  items,
  columns = 3,
  ordered = false,
}: {
  items: Picture[];
  columns?: 2 | 3;
  /** The pictures are steps. */
  ordered?: boolean;
}) {
  const List = ordered ? "ol" : "ul";
  return (
    // The wrapper keeps the list out of reach of the docs' styles for prose lists.
    <div className="@container my-1">
      <List
        className={cn(
          "grid gap-x-3 gap-y-5",
          columns === 2 ? "@[32rem]:grid-cols-2" : "@[28rem]:grid-cols-2 @[38rem]:grid-cols-3",
        )}
      >
        {items.map(({ title, caption, art, wide }, index) => (
          // Subgrid: panels of one row share their height, and titles line up.
          <li
            key={index}
            className={cn("row-span-2 grid grid-rows-subgrid gap-0", wide && "col-span-full")}
          >
            <figure className="row-span-2 grid min-w-0 grid-rows-subgrid gap-2">
              <div
                aria-hidden="true"
                className="flex min-w-0 items-center justify-center rounded-lg bg-secondary/60 px-2 py-5 dark:bg-foreground/5"
              >
                {art}
              </div>
              <figcaption className="text-[0.9375rem] leading-snug">
                <strong className="block text-base">{title}</strong>
                <span className="text-muted-foreground">{caption}</span>
              </figcaption>
            </figure>
          </li>
        ))}
      </List>
    </div>
  );
}

/** Two drawings with an arrow between them, one above the other where space is narrow. */
export function BeforeAfter({ before, after }: { before: ReactNode; after: ReactNode }) {
  return (
    <div className="@container w-full">
      <div className="flex flex-col items-center justify-center gap-3 @[30rem]:flex-row @[30rem]:gap-6">
        {before}
        <svg
          viewBox="0 0 24 16"
          width="28"
          height="19"
          fill="none"
          strokeWidth="2.5"
          className="shrink-0 rotate-90 stroke-primary @[30rem]:rotate-0"
        >
          <path d="M1 8h20M15 2l6 6-6 6" />
        </svg>
        {after}
      </div>
    </div>
  );
}
