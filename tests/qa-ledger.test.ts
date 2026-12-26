import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ledger = readFileSync(join(process.cwd(), "docs", "qa", "core-features.md"), "utf8");
const rows = ledger.split("\n").filter((line) => /^\| (?!Promise)/.test(line));

/** The call that declares a test, such as `test.skip(`, for a title written as plain text. */
function declaration(source: string, title: string): string | undefined {
  const at = source.indexOf(`(${JSON.stringify(title)}`);
  return at === -1 ? undefined : /[\w.]+$/.exec(source.slice(0, at))?.[0];
}

describe("core features (docs/qa/core-features.md)", () => {
  it("has promises", () => {
    expect(rows.length).toBeGreaterThan(30);
  });

  it.each(rows)("%s", (row) => {
    const proof = /\| `(e2e\/[\w-]+\.spec\.ts) › (.+)` \|$/.exec(row);
    expect(proof, "a promise needs a proof: `e2e/file.spec.ts › title`").not.toBeNull();
    const [, file, title] = proof!;
    const path = join(process.cwd(), file!);
    expect(existsSync(path), `${file} exists`).toBe(true);
    // A removed, renamed, skipped or known-to-fail test proves nothing.
    expect(declaration(readFileSync(path, "utf8"), title!)).toBe("test");
  });
});
