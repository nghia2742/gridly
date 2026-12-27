import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { markdown } from "../bench/report-markdown.mjs";

const read = (path: string) => readFileSync(resolve(path), "utf8");

describe("docs/performance.md", () => {
  // Both come from `pnpm bench:report`; neither is edited by hand.
  it("says what the data of the site's page says", () => {
    const data = JSON.parse(read("apps/playground/components/docs/performance-results.json"));
    expect(read("docs/performance.md")).toBe(markdown(data));
  });
});
