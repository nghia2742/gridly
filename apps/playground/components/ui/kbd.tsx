import type { ComponentProps } from "react";
import { cn } from "cn";

/**
 * shadcn's Kbd, with a border and the text color of the page: its `muted` fill is almost
 * the color of this site's dark background. Keys can be selected and copied with the text.
 */
function Kbd({ className, ...props }: ComponentProps<"kbd">) {
  return (
    <kbd
      data-slot="kbd"
      className={cn(
        // The negative margin keeps a line of text as tall as one without keys.
        "relative -my-0.5 inline-flex h-5.5 w-fit min-w-5.5 items-center justify-center gap-1 rounded-[5px] border border-border bg-muted px-1.5 align-middle font-sans text-xs font-medium whitespace-nowrap text-foreground",
        className,
      )}
      {...props}
    />
  );
}

/** Keys pressed together. */
function KbdGroup({ className, ...props }: ComponentProps<"kbd">) {
  return (
    <kbd
      data-slot="kbd-group"
      className={cn("relative inline-flex items-center gap-1 align-middle font-sans", className)}
      {...props}
    />
  );
}

export { Kbd, KbdGroup };
