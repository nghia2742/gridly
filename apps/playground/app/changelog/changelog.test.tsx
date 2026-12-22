// @vitest-environment jsdom

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ChangelogPage from "./page.js";

const file = readFileSync(join(process.cwd(), "CHANGELOG.md"), "utf8");

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

function renderPage(changelog: string) {
  vi.stubEnv("GRIDLY_CHANGELOG", changelog);
  return render(createElement(ChangelogPage));
}

describe("changelog page", () => {
  it("shows every version and every entry of CHANGELOG.md", () => {
    const { container } = renderPage(file);
    const versions = [...file.matchAll(/^## \[(\d[^\]]*)\]/gm)].map((match) => match[1] ?? "");
    expect(versions).toContain("0.1.0");
    for (const version of versions) {
      const heading = screen.getByRole("heading", { level: 2, name: version });
      expect(heading.closest("section")?.id).toBe(`v${version}`);
    }
    expect(container.querySelectorAll("li")).toHaveLength(file.match(/^- /gm)?.length ?? 0);
    // No Markdown is left over in the text.
    expect(container.textContent).not.toMatch(/\*\*|`|\]\(/);
  });

  it("dates a release, links it to GitHub and marks what is not released", () => {
    renderPage(
      [
        "## [Unreleased]",
        "### Added",
        "- See [the API](docs/API.md)",
        "## [0.1.0] - 2026-12-21",
        "First.",
        "[0.1.0]: https://github.com/nghia2742/gridly/releases/tag/v0.1.0",
      ].join("\n"),
    );
    expect(screen.getByText("Not on npm yet")).toBeDefined();
    expect(screen.getByText("December 21, 2026").getAttribute("datetime")).toBe("2026-12-21");
    expect(screen.getByRole("link", { name: "Release on GitHub" }).getAttribute("href")).toBe(
      "https://github.com/nghia2742/gridly/releases/tag/v0.1.0",
    );
    expect(screen.getByRole("link", { name: "the API" }).getAttribute("href")).toBe(
      "https://github.com/nghia2742/gridly/blob/main/docs/API.md",
    );
  });
});
