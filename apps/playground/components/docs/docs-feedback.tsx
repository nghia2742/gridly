import { GITHUB_DISCUSSIONS_URL } from "@/lib/github";

const linkClass =
  "rounded-sm font-medium text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/** Where readers can ask or suggest something, at the end of every documentation page. */
export function DocsFeedback() {
  return (
    <p className="mt-6 max-w-[860px] text-sm text-muted-foreground">
      Missing something?{" "}
      <a href={`${GITHUB_DISCUSSIONS_URL}/categories/ideas`} className={linkClass}>
        Suggest a feature
      </a>{" "}
      or{" "}
      <a href={`${GITHUB_DISCUSSIONS_URL}/categories/q-a`} className={linkClass}>
        ask a question
      </a>{" "}
      on GitHub.
    </p>
  );
}
