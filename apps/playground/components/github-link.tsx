import { GitHubMark, LineIcon } from "@/components/line-icon";
import { GITHUB_REPO_URL, formatStarsLong, formatStarsShort } from "@/lib/github";
import { cn } from "@/lib/utils";

/** The short count is drawn for the eye; screen readers hear the full count in words instead. */
function StarCount({ stars, className }: { stars: number; className?: string }) {
  return (
    <span data-github-stars className={cn("inline-flex items-center gap-1", className)}>
      <LineIcon name="star" className="size-3.5" />
      <span aria-hidden="true" className="tabular-nums">
        {formatStarsShort(stars)}
      </span>
      <span className="sr-only">, {formatStarsLong(stars)}</span>
    </span>
  );
}

/**
 * A link to Gridly's GitHub repository. `stars` is `null` when the count could not be fetched;
 * the link then shows without it.
 */
export function GitHubLink({
  stars,
  variant,
}: {
  stars: number | null;
  variant: "header" | "footer";
}) {
  if (variant === "header") {
    return (
      <a
        href={GITHUB_REPO_URL}
        // The narrowest phones have no room for it; the footer has the link too.
        className="flex h-9 items-center gap-1.5 rounded-lg px-2 max-[350px]:hidden text-sm font-medium text-foreground transition-colors hover:bg-(--glass-lo) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <GitHubMark />
        <span className="sr-only">Gridly on GitHub</span>
        {/* On phones the header has no room for the count; screen readers still get it. */}
        {stars !== null ? (
          <StarCount stars={stars} className="max-sm:sr-only text-muted-foreground" />
        ) : null}
      </a>
    );
  }

  return (
    <a
      href={GITHUB_REPO_URL}
      className="inline-flex items-center gap-2 rounded-sm text-paper/80 transition-colors hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper"
    >
      <GitHubMark />
      <span>Source on GitHub</span>
      {stars !== null ? <StarCount stars={stars} /> : null}
    </a>
  );
}
