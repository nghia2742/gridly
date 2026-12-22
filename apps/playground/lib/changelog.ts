/** The Markdown that `CHANGELOG.md` uses inside a line. */
export type ChangelogInline =
  | { type: "text"; text: string }
  | { type: "code"; text: string }
  | { type: "strong"; children: ChangelogInline[] }
  | { type: "link"; href: string; children: ChangelogInline[] };

export type ChangelogBlock =
  { type: "paragraph"; content: ChangelogInline[] } | { type: "list"; items: ChangelogInline[][] };

export interface ChangelogGroup {
  /** Such as "Added", "Fixed" or "Upgrading from 0.1.0". */
  title: string;
  blocks: ChangelogBlock[];
}

export interface ChangelogRelease {
  /** Anchor of the release, such as `v0.1.0` or `unreleased`. */
  id: string;
  /** `null` for the changes that are not released yet. */
  version: string | null;
  /** ISO day, `null` while unreleased. */
  date: string | null;
  /** From the link references at the end of the file. */
  href: string | null;
  /** Text above the first group. */
  intro: ChangelogBlock[];
  groups: ChangelogGroup[];
}

const inlinePattern = /`([^`]+)`|\*\*((?:`[^`]*`|[^*])+)\*\*|\[((?:`[^`]*`|[^\]])+)\]\(([^)\s]+)\)/;

export function parseInline(text: string): ChangelogInline[] {
  const nodes: ChangelogInline[] = [];
  let rest = text;
  while (rest !== "") {
    const match = inlinePattern.exec(rest);
    if (match === null) {
      nodes.push({ type: "text", text: rest });
      break;
    }
    if (match.index > 0) nodes.push({ type: "text", text: rest.slice(0, match.index) });
    const [whole, code, strong, label, href] = match;
    if (code !== undefined) {
      nodes.push({ type: "code", text: code });
    } else if (strong !== undefined) {
      nodes.push({ type: "strong", children: parseInline(strong) });
    } else if (label !== undefined && href !== undefined) {
      nodes.push({ type: "link", href, children: parseInline(label) });
    }
    rest = rest.slice(match.index + whole.length);
  }
  return nodes;
}

/** Paragraphs and flat bullet lists. An indented line continues the bullet above it. */
function parseBlocks(lines: readonly string[]): ChangelogBlock[] {
  const raw: Array<{ type: "paragraph"; text: string } | { type: "list"; items: string[] }> = [];
  let open = false;
  for (const line of lines) {
    const text = line.trim();
    const last = raw.at(-1);
    if (text === "") {
      open = false;
    } else if (line.startsWith("- ")) {
      if (last?.type === "list") last.items.push(text.slice(2));
      else raw.push({ type: "list", items: [text.slice(2)] });
      open = true;
    } else if (/^\s*([-*+]|\d+\.) |^#|^```|^\|/.test(line)) {
      // Shown as plain text it would look broken, so say so while building.
      throw new Error(`The changelog page cannot show this line of CHANGELOG.md: ${line}`);
    } else if (open && last?.type === "list") {
      last.items.push(`${last.items.pop() ?? ""} ${text}`);
    } else if (open && last?.type === "paragraph") {
      last.text += ` ${text}`;
    } else {
      raw.push({ type: "paragraph", text });
      open = true;
    }
  }
  return raw.map((block) =>
    block.type === "list"
      ? { type: "list", items: block.items.map(parseInline) }
      : { type: "paragraph", content: parseInline(block.text) },
  );
}

/**
 * Reads the releases of a changelog in the Keep a Changelog format, in file order.
 * An `[Unreleased]` section with nothing in it is left out.
 */
export function parseChangelog(markdown: string): ChangelogRelease[] {
  const references = new Map<string, string>();
  const releases: Array<{
    version: string | null;
    date: string | null;
    intro: string[];
    groups: Array<{ title: string; lines: string[] }>;
  }> = [];

  for (const line of markdown.split(/\r?\n/)) {
    const reference = /^\[([^\]]+)\]: (\S+)$/.exec(line);
    if (reference?.[1] !== undefined && reference[2] !== undefined) {
      references.set(reference[1], reference[2]);
      continue;
    }
    if (line.startsWith("## ")) {
      const heading = /^## \[(?:Unreleased|(\d+\.\d+\.\d+\S*))\](?: - (\d{4}-\d{2}-\d{2}))?$/.exec(
        line,
      );
      if (heading === null) throw new Error(`Unknown release heading in CHANGELOG.md: ${line}`);
      releases.push({
        version: heading[1] ?? null,
        date: heading[2] ?? null,
        intro: [],
        groups: [],
      });
      continue;
    }
    const release = releases.at(-1);
    // The title and the note on the format.
    if (release === undefined) continue;
    if (line.startsWith("### ")) release.groups.push({ title: line.slice(4).trim(), lines: [] });
    else (release.groups.at(-1)?.lines ?? release.intro).push(line);
  }

  if (releases.length === 0) throw new Error("CHANGELOG.md has no releases");

  return releases
    .map(({ version, date, intro, groups }) => ({
      id: version === null ? "unreleased" : `v${version}`,
      version,
      date,
      href: references.get(version ?? "Unreleased") ?? null,
      intro: parseBlocks(intro),
      groups: groups
        .map(({ title, lines }) => ({ title, blocks: parseBlocks(lines) }))
        .filter((group) => group.blocks.length > 0),
    }))
    .filter(
      (release) =>
        release.version !== null || release.intro.length > 0 || release.groups.length > 0,
    );
}

/** `2026-12-21` as `December 21, 2026`, the same day in every time zone. */
export function formatReleaseDate(date: string): string {
  return new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(`${date}T00:00:00Z`),
  );
}
