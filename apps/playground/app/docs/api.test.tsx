// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import ts from "typescript";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { columnProps, gridProps, propGuides } from "../../components/docs/api-data.js";
import { searchDocs } from "../../components/docs/docs-pages.js";
import ApiReferencePage from "./api/page.js";

const root = process.cwd();

/** What the package really has, read from its source. */
function surface() {
  const entry = join(root, "packages/react/src/index.ts");
  const program = ts.createProgram([entry], {
    jsx: ts.JsxEmit.ReactJSX,
    module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext,
    strict: true,
    noEmit: true,
    skipLibCheck: true,
  });
  const checker = program.getTypeChecker();
  const exports = checker.getExportsOfModule(
    checker.getSymbolAtLocation(program.getSourceFile(entry)!)!,
  );
  const declared = (name: string) => {
    const symbol = exports.find((item) => item.name === name)!;
    return checker.getDeclaredTypeOfSymbol(checker.getAliasedSymbol(symbol));
  };
  // GridProps is a union: a prop of either side counts.
  const propsOf = (type: ts.Type): string[] =>
    (type.isUnion() ? type.types : [type]).flatMap((part) =>
      checker.getPropertiesOfType(part).map((property) => property.name),
    );
  return {
    gridProps: [...new Set(propsOf(declared("GridProps")))],
    columnProps: propsOf(declared("GridColumnDef")),
    cellTypes: (declared("GridEditorKind") as ts.UnionType).types.map(
      (type) => (type as ts.StringLiteralType).value,
    ),
    types: exports
      .filter((item) => !(checker.getAliasedSymbol(item).flags & ts.SymbolFlags.Value))
      .map((item) => item.name),
  };
}

describe("API reference", () => {
  let actual: ReturnType<typeof surface>;
  beforeAll(() => {
    actual = surface();
  }, 60_000);
  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
  });

  /** The names in the first column of the table in a section. */
  const namesIn = (container: HTMLElement, id: string) =>
    Array.from(container.querySelectorAll(`#${id} tbody td:first-child code`)).flatMap((code) =>
      code.textContent!.split(" / "),
    );

  it("lists every prop, column field, cell type, exported type and CSS class", () => {
    vi.stubEnv("GRIDLY_API_DOC", readFileSync(join(root, "docs/API.md"), "utf8"));
    const { container } = render(<ApiReferencePage />);
    const missing = (expected: string[], found: string[]) =>
      expected.filter((name) => !found.includes(name));

    expect(missing(actual.gridProps, namesIn(container, "props"))).toEqual([]);
    expect(missing(actual.columnProps, namesIn(container, "columns"))).toEqual([]);
    const editor = Array.from(container.querySelectorAll("#columns tbody tr")).find(
      (row) => row.querySelector("code")?.textContent === "editor",
    )!;
    expect(actual.cellTypes.filter((type) => !editor.textContent!.includes(`"${type}"`))).toEqual([]);
    const types = container.querySelector("#exports")!;
    expect(
      missing(
        actual.types,
        Array.from(types.querySelectorAll("code"), (code) => code.textContent!),
      ),
    ).toEqual([]);

    const source = readFileSync(join(root, "packages/themes/src/styles.css"), "utf8");
    const styled = [...new Set(source.match(/(?<=\.)gridly-[a-z-]+/g))];
    expect(missing(styled, namesIn(container, "styling"))).toEqual([]);
  });

  it("narrows the page to what matches its filter, until Escape", () => {
    const { container } = render(<ApiReferencePage />);
    const input = screen.getByRole("searchbox", { name: "Filter the API" });
    const shown = () =>
      Array.from(container.querySelectorAll("section:not([hidden]) tbody tr:not([hidden])"));

    fireEvent.change(input, { target: { value: "pasteMerged" } });
    expect(shown().map((row) => row.id)).toEqual(["prop-pasteMerged"]);
    expect(screen.getByRole("status").textContent).toContain("1 match for");
    // The links of a row are not part of what it says.
    fireEvent.change(input, { target: { value: "guide for" } });
    expect(shown()).toEqual([]);

    fireEvent.keyDown(input, { key: "Escape" });
    expect(container.querySelectorAll("[hidden]")).toHaveLength(0);
  });

  it("gives guides only to names the tables have", () => {
    const names: string[] = [...gridProps, ...columnProps].map(([name]) => name);
    expect([...propGuides.keys()].filter((name) => !names.includes(name))).toEqual([]);
  });

  it("is found by the docs search under every such name", () => {
    const names = [...actual.gridProps, ...actual.columnProps, ...actual.types, ...actual.cellTypes];
    const words = ["upload", "image", "avatar", "trim", "vnd", "pasteMerged", "leading zero"];
    expect([...names, ...words].filter((name) => searchDocs(name).length === 0)).toEqual([]);
  });
});
