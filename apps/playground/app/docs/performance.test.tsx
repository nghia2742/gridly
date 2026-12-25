// @vitest-environment jsdom

import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { performance } from "@/components/docs/performance-data";
import PerformanceDocsPage from "./performance/page.js";

afterEach(cleanup);

describe("performance page", () => {
  it("writes out every time it draws", () => {
    const { container } = render(createElement(PerformanceDocsPage));
    const rows = Array.from(container.querySelectorAll("#at-a-glance li"), (row) => row.textContent);
    expect(rows).toEqual([
      "Edit a cell0.12 s",
      "Sort 10,000 rows0.13 s",
      "Paste 5,000 cells0.17 s",
      "Paste 50,000 cells0.37 s",
    ]);
  });

  // The report is the source; the data module is a copy that has to be edited with it.
  it("agrees with the report", () => {
    const report = readFileSync(resolve("docs/performance.md"), "utf8");
    const medianOf = (row: string) => {
      const line = report.split("\n").find((text) => text.startsWith(`| ${row}`));
      return Math.round(Number(line?.split("|")[2]));
    };
    expect(performance.actions.map(({ median }) => median)).toEqual([
      medianOf("Edit one cell, 10,000 rows"),
      medianOf("Sort by name (text)"),
      medianOf("Paste 5,000 cells"),
      medianOf("Paste 50,000 cells"),
    ]);
    expect(report).toContain(`| Date | ${performance.date} |`);
    expect(report).toContain(`${performance.mountedRows} rows are in the DOM`);
  });
});
