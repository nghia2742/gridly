// @vitest-environment jsdom

import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { columnRun, rowRun } from "@/components/docs/performance-data";
import PerformanceDocsPage from "./performance/page.js";

afterEach(cleanup);

describe("performance page", () => {
  it("writes out every timing it draws", () => {
    const { container } = render(createElement(PerformanceDocsPage));
    const text = container.querySelector("#at-a-glance")!.textContent;
    const drawn = [
      ...rowRun.pastes.map((paste) => paste.median),
      ...columnRun.grids.flatMap((grid) => [grid.on.keys, grid.off.keys]),
    ];
    for (const value of drawn) expect(text).toContain(`${value.toLocaleString("en-US")} ms`);
  });

  // The report is the source; the data module is a copy that has to be edited with it.
  it("agrees with the results table of the report", () => {
    const report = readFileSync(resolve("docs/performance.md"), "utf8");
    const medians = Array.from(
      report.matchAll(/^\| (?:Navigation|Scroll|Sort|Filter|Edit|Paste|Undo)[^|]*\| ([\d.]+) \|/gm),
      (match) => Math.round(Number(match[1])),
    );
    // The report also times an edit with 1,000 and 100 rows; the page leaves those out.
    for (const { median } of rowRun.results) expect(medians).toContain(median);
  });
});
