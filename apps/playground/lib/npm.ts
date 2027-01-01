export const NPM_PACKAGE = "@niano/gridly";
/** The day of the first release: no downloads come before it. */
const FIRST_DAY = Date.UTC(2026, 11, 21);
const DAY = 86_400_000;

/**
 * All npm downloads of Gridly so far, or `null` when npm cannot be reached or answers with
 * something unexpected. The range API only covers 18 months, so it is asked a year at a time.
 */
export async function getNpmDownloads(now = Date.now()): Promise<number | null> {
  const ranges: string[] = [];
  const day = (time: number) => new Date(time).toISOString().slice(0, 10);
  for (let from = FIRST_DAY; from <= now; from += 365 * DAY) {
    ranges.push(`${day(from)}:${day(Math.min(from + 364 * DAY, now))}`);
  }
  try {
    const totals = await Promise.all(
      ranges.map(async (range) => {
        const response = await fetch(
          `https://api.npmjs.org/downloads/range/${range}/${NPM_PACKAGE}`,
          { next: { revalidate: 3600 }, signal: AbortSignal.timeout(5000) },
        );
        if (!response.ok) return null;
        const body = (await response.json()) as { downloads?: Array<{ downloads?: unknown }> };
        if (!Array.isArray(body.downloads)) return null;
        return body.downloads.reduce(
          (sum, entry) => sum + (typeof entry.downloads === "number" ? entry.downloads : 0),
          0,
        );
      }),
    );
    return totals.includes(null) ? null : totals.reduce<number>((sum, n) => sum + n!, 0);
  } catch {
    return null;
  }
}
