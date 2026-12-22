import { describe, expect, it } from "vitest";
import { formatReleaseDate, parseChangelog, parseInline } from "./changelog.js";

const sample = `# Changelog

About the format.

## [Unreleased]

## [0.2.0] - 2027-01-05

### Upgrading from 0.1.0

- **Install Zod.** Run
  \`npm install zod\`.

### Fixed

- One
- Two

## [0.1.0] - 2026-12-21

The first release.

[Unreleased]: https://example.com/compare
[0.2.0]: https://example.com/v0.2.0
`;

describe("parseChangelog", () => {
  it("reads versions, dates, links and groups in order, without an empty Unreleased", () => {
    const releases = parseChangelog(sample);
    expect(releases.map(({ id, version, date, href }) => ({ id, version, date, href }))).toEqual([
      { id: "v0.2.0", version: "0.2.0", date: "2027-01-05", href: "https://example.com/v0.2.0" },
      { id: "v0.1.0", version: "0.1.0", date: "2026-12-21", href: null },
    ]);
    expect(releases[0]?.groups.map((group) => group.title)).toEqual([
      "Upgrading from 0.1.0",
      "Fixed",
    ]);
    expect(releases[1]?.intro).toEqual([
      { type: "paragraph", content: [{ type: "text", text: "The first release." }] },
    ]);
  });

  it("joins a bullet that wraps over two lines", () => {
    expect(parseChangelog(sample)[0]?.groups[0]?.blocks).toEqual([
      {
        type: "list",
        items: [
          [
            { type: "strong", children: [{ type: "text", text: "Install Zod." }] },
            { type: "text", text: " Run " },
            { type: "code", text: "npm install zod" },
            { type: "text", text: "." },
          ],
        ],
      },
    ]);
  });

  it("keeps an Unreleased section that has content", () => {
    const [first] = parseChangelog("## [Unreleased]\n\n### Added\n\n- New\n");
    expect(first).toMatchObject({ id: "unreleased", version: null, date: null });
  });

  it("fails on an empty file, a heading it does not know and Markdown it cannot show", () => {
    expect(() => parseChangelog("")).toThrow("no releases");
    expect(() => parseChangelog("## 0.3.0\n")).toThrow("Unknown release heading");
    expect(() => parseChangelog("## [0.3.0]\n\n- One\n  - Nested\n")).toThrow("Nested");
  });
});

describe("parseInline", () => {
  it("reads code inside bold text and links", () => {
    expect(parseInline("**`height` prop.** See [`API.md`](docs/API.md), 2 * 3")).toEqual([
      {
        type: "strong",
        children: [
          { type: "code", text: "height" },
          { type: "text", text: " prop." },
        ],
      },
      { type: "text", text: " See " },
      { type: "link", href: "docs/API.md", children: [{ type: "code", text: "API.md" }] },
      { type: "text", text: ", 2 * 3" },
    ]);
  });
});

it("formats the release day without shifting it", () => {
  expect(formatReleaseDate("2026-12-21")).toBe("December 21, 2026");
});
