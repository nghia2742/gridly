// @vitest-environment jsdom

import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { openStackblitz } from "./open-stackblitz";
import { defaultSettings, type PlaygroundSettings } from "./settings";
import { stackblitzNote, stackblitzProject, type ProjectFiles } from "./stackblitz-project";

const project = (change: Partial<PlaygroundSettings> = {}, version = "0.1.0") =>
  stackblitzProject({ ...defaultSettings, ...change }, version);
const app = (change: Partial<PlaygroundSettings> = {}, version = "0.1.0") =>
  project(change, version)["src/App.tsx"] as string;

/** Settings whose props exist only from 0.2.0. */
const newer: Partial<PlaygroundSettings> = {
  height: "60vh",
  hideable: false,
  columnVirtualization: "on",
  columnOverscan: 10,
};

describe("the StackBlitz project", () => {
  it("installs the given version from npm", () => {
    const manifest = JSON.parse(project({}, "0.3.1")["package.json"] as string);
    expect(manifest.dependencies["@niano/gridly"]).toBe("^0.3.1");
    expect(manifest.dependencies["@niano/gridly-themes"]).toBe("^0.3.1");
  });

  it("is a form with validation, a server check and Save by default", () => {
    const code = app();
    expect(code).toContain("createPeople(10000)");
    expect(code).toContain("useGridForm<Person>");
    expect(code).toContain("{...form.gridProps}");
    expect(code).toContain("<GridErrorList form={form} />");
    expect(code).toContain("validateAsync: checkEmails");
    expect(code).toContain("setTimeout(resolve, 800)");
    expect(code).toContain("row.salary > 500_000");
    expect(code).toContain('defaultColumnPinning={{ left: ["name"], right: [] }}');
    expect(code).not.toContain("rowHeight");
  });

  it("follows the settings", () => {
    const code = app({
      rows: 100,
      sortable: false,
      filterable: false,
      pinnable: false,
      resizable: false,
      reorderable: false,
      rowHeight: 44,
      overscan: 20,
      asyncEmail: false,
      serverErrors: false,
    });
    expect(code).toContain("createPeople(100)");
    expect(code).toContain("sortable: false, pinnable: false");
    expect(code).toContain("resizable: false, reorderable: false");
    expect(code).not.toContain("filterable");
    expect(code).toContain("rowHeight={44}");
    expect(code).toContain("overscan={20}");
    expect(code).not.toContain("checkEmails");
    expect(code).not.toContain("500_000");
  });

  it("makes saving fail when asked", () => {
    expect(app({ submitFails: true })).toContain("throw new Error");
  });

  it("is a plain read-only grid with editing off", () => {
    const code = app({ editable: false });
    expect(code).not.toContain("useGridForm");
    expect(code).not.toContain("editable");
    expect(code).not.toContain("validate");
    expect(code).toContain("data={people}");
  });

  it("adds the custom theme's stylesheet only when chosen", () => {
    expect(project()["src/styles.css"]).toBeUndefined();
    const files = project({ theme: "custom" });
    expect(files["src/main.tsx"]).toContain('import "./styles.css";');
    expect(files["src/App.tsx"]).toContain('className="my-grid-theme"');
  });

  it("keeps the custom theme's tokens the same as the site's", () => {
    const css = project({ theme: "custom" })["src/styles.css"] as string;
    const site = readFileSync("apps/playground/app/globals.css", "utf8");
    for (const selector of [".demo-grid--custom", ".dark .demo-grid--custom"]) {
      const block = site.split(`\n${selector} {`)[1]?.split("}")[0] ?? "";
      const tokens = block.match(/--gridly-[\w-]+: [^;]+;/g) ?? [];
      expect(tokens.length).toBeGreaterThan(5);
      for (const token of tokens) expect(css).toContain(token);
    }
  });

  it("uses only the 0.1.0 API for 0.1.x", () => {
    const code = app(newer);
    for (const absent of ["height=", "hideable", "columnVirtualization", "columnOverscan"]) {
      expect(code).not.toContain(absent);
    }
    expect(code).not.toContain('editor: "select"');
    expect(code).not.toContain('editor: "checkbox"');
    expect(code).toContain("editable: false");
  });

  it("uses the newer API from 0.2.0", () => {
    const code = app(newer, "0.2.0");
    expect(code).toContain('height="60vh"');
    expect(code).toContain("hideable: false");
    expect(code).toContain("columnVirtualization={true}");
    expect(code).toContain("columnOverscan={10}");
    expect(code).toContain('editor: "select"');
    expect(code).toContain('editor: "checkbox"');
    expect(code).not.toContain("editable: false");
  });

  it("adds number columns up to the chosen count", () => {
    const code = app({ columns: 120 });
    expect(code).toContain("Array.from({ length: 113 }, (_, index) => index + 8)");
    expect(code).toContain("...extraNumbers.map((column) => ({");
    expect(app()).not.toContain("extraNumbers");
    expect(stackblitzNote({ ...defaultSettings, columns: 30 }, "0.1.0")).toBe(
      "Virtual columns need Gridly 0.2.0.",
    );
    const off = { ...defaultSettings, columns: 300, columnVirtualization: "off" as const };
    expect(stackblitzNote(off, "0.1.0")).toBeNull();
  });

  it("notes only what the reader changed and 0.1.x lacks", () => {
    expect(stackblitzNote(defaultSettings, "0.1.0")).toBeNull();
    const off = { ...defaultSettings, hideable: false, columnVirtualization: "off" as const };
    expect(stackblitzNote(off, "0.1.0")).toBeNull();
    const changed = { ...defaultSettings, ...newer };
    expect(stackblitzNote(changed, "0.1.0")).toBe("Height and virtual columns need Gridly 0.2.0.");
    expect(stackblitzNote({ ...defaultSettings, height: "80vh" }, "0.1.0")).toBe(
      "Height needs Gridly 0.2.0.",
    );
    expect(stackblitzNote(changed, "0.2.0")).toBeNull();
  });
});

describe("boilerplate shared with examples/stackblitz", () => {
  const example = (path: string) => readFileSync(`examples/stackblitz/${path}`, "utf8");

  it.each(["index.html", "vite.config.ts", "tsconfig.json", "src/main.tsx"])("%s", (path) => {
    expect(project()[path]).toBe(example(path));
  });

  it("package.json, apart from the name and the Gridly version", () => {
    const published = JSON.parse(example("package.json"));
    const version = String(published.dependencies["@niano/gridly"]).slice(1);
    const generated = JSON.parse(project({}, version)["package.json"] as string);
    expect({ ...generated, name: published.name }).toEqual(published);
  });
});

describe("opening StackBlitz", () => {
  afterEach(() => vi.restoreAllMocks());

  it("posts the project to a new tab and leaves nothing behind", () => {
    const forms: HTMLFormElement[] = [];
    const connected: boolean[] = [];
    vi.spyOn(HTMLFormElement.prototype, "submit").mockImplementation(function (
      this: HTMLFormElement,
    ) {
      connected.push(this.isConnected);
      forms.push(this);
    });
    const files: ProjectFiles = { "src/App.tsx": "a\nb", "app/[id].ts": "c" };
    openStackblitz(files);
    const [sent] = forms;
    expect(connected).toEqual([true]);

    expect(sent?.method).toBe("post");
    expect(sent?.target).toBe("_blank");
    expect(sent?.getAttribute("rel")).toBe("noopener");
    expect(sent?.action).toBe("https://stackblitz.com/run?file=src%2FApp.tsx");
    const fields = Object.fromEntries(
      Array.from(sent?.querySelectorAll("input") ?? [], (input) => [input.name, input.value]),
    );
    expect(fields["project[template]"]).toBe("node");
    expect(fields["project[title]"]).toBe("Gridly example");
    expect(fields["project[files][src/App.tsx]"]).toBe("a\nb");
    expect(fields["project[files][app/%5Bid%5D.ts]"]).toBe("c");
    expect(document.querySelector("form")).toBeNull();
  });
});
