export const GITHUB_REPO = "nghia2742/gridly";
export const GITHUB_REPO_URL = `https://github.com/${GITHUB_REPO}`;
export const GITHUB_DISCUSSIONS_URL = `${GITHUB_REPO_URL}/discussions`;

/** How long, in seconds, a fetched star count is reused before Next.js fetches it again. */
export const GITHUB_REVALIDATE = 3600;

/**
 * The repository's star count, or `null` when GitHub cannot be reached, rate limits the request
 * or answers with something unexpected. Runs on the server, so visitors never call GitHub.
 */
export async function getGitHubStars(): Promise<number | null> {
  try {
    const response = await fetch(`https://api.github.com/repos/${GITHUB_REPO}`, {
      headers: { Accept: "application/vnd.github+json" },
      next: { revalidate: GITHUB_REVALIDATE },
      // A slow API must not hold up a build or a page.
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;
    const body: unknown = await response.json();
    const stars =
      typeof body === "object" && body !== null && "stargazers_count" in body
        ? body.stargazers_count
        : undefined;
    return typeof stars === "number" && Number.isInteger(stars) && stars >= 0 ? stars : null;
  } catch {
    return null;
  }
}

/** Short form for the screen, such as `12` or `1.2K`. */
export function formatStarsShort(stars: number): string {
  return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(
    stars,
  );
}

/** Full form for screen readers, such as `1 star` or `1,234 stars`. */
export function formatStarsLong(stars: number): string {
  return `${stars.toLocaleString("en")} ${stars === 1 ? "star" : "stars"}`;
}
