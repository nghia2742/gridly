import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { shortcuts } from "../apps/playground/components/docs/shortcuts.js";

/** The lines of the tables in a file of docs/qa, without their headings. */
const rowsOf = (file: string) =>
  readFileSync(join(process.cwd(), "docs", "qa", file), "utf8")
    .split("\n")
    .filter((line) => /^\| (?!Promise|ID|Keys \| Proof)/.test(line));

/** The call that declares a test, such as `test.skip(`, for a title written as plain text. */
function declaration(source: string, title: string): string | undefined {
  const at = source.indexOf(`(${JSON.stringify(title)}`);
  return at === -1 ? undefined : /[\w.]+$/.exec(source.slice(0, at))?.[0];
}

/** Fails unless the last cell of the row names a test that exists and runs. */
function expectProof(row: string): void {
  const proof = /\| `(e2e\/[\w-]+\.spec\.ts) › (.+)` \|$/.exec(row);
  expect(proof, "a promise needs a proof: `e2e/file.spec.ts › title`").not.toBeNull();
  const [, file, title] = proof!;
  const path = join(process.cwd(), file!);
  expect(existsSync(path), `${file} exists`).toBe(true);
  // A removed, renamed, skipped or known-to-fail test proves nothing.
  expect(declaration(readFileSync(path, "utf8"), title!)).toBe("test");
}

describe("core features (docs/qa/core-features.md)", () => {
  const rows = rowsOf("core-features.md");

  it("has promises", () => {
    expect(rows.length).toBeGreaterThan(30);
  });

  it.each(rows)("%s", expectProof);
});

describe("shortcuts (docs/qa/shortcuts.md)", () => {
  const rows = rowsOf("shortcuts.md");

  it("covers exactly the shortcuts of /docs/keyboard", () => {
    const covered = rows.flatMap((row) => /^\| `(\w+)` \|/.exec(row)?.[1] ?? []);
    const listed = Object.values(shortcuts).flatMap((group) => group.map(({ id }) => id));
    expect([...new Set(covered)].sort()).toEqual([...listed].sort());
  });

  it.each(rows)("%s", expectProof);
});
