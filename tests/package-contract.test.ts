import { execSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import ts from "typescript";

/**
 * What the packages promise a consumer (GRID-028): which files they ship,
 * what they export, which dependencies their built code needs, and that the
 * declarations resolve in a strict ESM TypeScript project. Needs `pnpm build`
 * first; `pnpm test` does that.
 */
const root = process.cwd();
const packageDir = (name: string) => join(root, "packages", name);
const manifest = (name: string) =>
  JSON.parse(readFileSync(join(packageDir(name), "package.json"), "utf8")) as {
    exports: Record<string, string | Record<string, string>>;
    files: string[];
    sideEffects: boolean | string[];
    dependencies?: Record<string, string>;
    peerDependencies?: Record<string, string>;
  };

function filesUnder(dir: string, extension: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) return filesUnder(path, extension);
    return path.endsWith(extension) ? [path] : [];
  });
}

/** Packages a file imports, as bare specifiers reduced to their package name. */
function importedPackages(file: string): string[] {
  const source = readFileSync(file, "utf8");
  const names = new Set<string>();
  for (const match of source.matchAll(/(?:from|import)\s*\(?\s*["']([^"'.][^"']*)["']/g)) {
    const specifier = match[1]!;
    const parts = specifier.split("/");
    names.add(specifier.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0]!);
  }
  return [...names];
}

describe("package manifests", () => {
  it("ship only built files, plus the stylesheets for themes", () => {
    expect(manifest("react").files).toEqual(["dist"]);
    expect(manifest("core").files).toEqual(["dist"]);
    expect(manifest("themes").files).toEqual(["src/styles.css", "src/shadcn.css"]);
  });

  it("npm packs no sources, tests or configs", { timeout: 60_000 }, () => {
    for (const name of ["core", "react", "themes"]) {
      const packed = JSON.parse(
        execSync("npm pack --dry-run --json --ignore-scripts", {
          cwd: packageDir(name),
          encoding: "utf8",
          stdio: ["ignore", "pipe", "ignore"],
        }),
      ) as Array<{ files: Array<{ path: string }> }>;
      const paths = packed[0]!.files.map((file) => file.path);
      const allowed =
        name === "themes"
          ? ["README.md", "package.json", "src/shadcn.css", "src/styles.css"]
          : null;
      if (allowed) expect(paths.sort()).toEqual(allowed);
      else {
        expect(paths.filter((path) => !path.startsWith("dist/")).sort()).toEqual([
          "README.md",
          "package.json",
        ]);
        expect(paths.some((path) => /\.test\.|\/testing\//.test(path))).toBe(false);
        // A map would point at sources that are not packed.
        expect(paths.filter((path) => path.endsWith(".map"))).toEqual([]);
        expect(paths).toContain("dist/index.js");
        expect(paths).toContain("dist/index.d.ts");
      }
    }
  });

  it("exposes one entry point per package and every target exists", () => {
    expect(Object.keys(manifest("react").exports)).toEqual(["."]);
    expect(Object.keys(manifest("core").exports)).toEqual(["."]);
    expect(Object.keys(manifest("themes").exports)).toEqual(["./styles.css", "./shadcn.css"]);
    for (const name of ["react", "core"]) {
      const entry = manifest(name).exports["."] as Record<string, string>;
      // "types" must come first, or TypeScript never reaches it.
      expect(Object.keys(entry)).toEqual(["types", "import"]);
      for (const target of Object.values(entry)) {
        expect(existsSync(join(packageDir(name), target)), `${name}: ${target}`).toBe(true);
      }
    }
    for (const target of Object.values(manifest("themes").exports)) {
      expect(existsSync(join(packageDir("themes"), String(target))), String(target)).toBe(true);
    }
  });

  it("marks the libraries free of side effects and the stylesheets as the only ones with any", () => {
    expect(manifest("react").sideEffects).toBe(false);
    expect(manifest("core").sideEffects).toBe(false);
    expect(manifest("themes").sideEffects).toEqual(["**/*.css"]);
  });

  it("declares React and React DOM as peers and never as dependencies", () => {
    const react = manifest("react");
    expect(react.peerDependencies).toEqual({
      react: "^18.0.0 || ^19.0.0",
      "react-dom": "^18.0.0 || ^19.0.0",
      zod: "^3.25.0 || ^4",
    });
    expect(Object.keys(react.dependencies ?? {})).not.toContain("react");
    expect(Object.keys(react.dependencies ?? {})).not.toContain("react-dom");
    expect(manifest("core").peerDependencies).toBeUndefined();
  });

  it("declares Zod as an optional peer for the column schema, never as a dependency", () => {
    const pkg = JSON.parse(readFileSync(join(packageDir("react"), "package.json"), "utf8"));
    expect(pkg.peerDependencies.zod).toBe("^3.25.0 || ^4");
    expect(pkg.peerDependenciesMeta).toEqual({ zod: { optional: true } });
    expect(Object.keys(pkg.dependencies ?? {})).not.toContain("zod");
    // The repo's own tests and the playground still use it.
    expect(pkg.devDependencies.zod).toBeDefined();
    expect(manifest("core").peerDependencies).toBeUndefined();
  });

  it("publish publicly, all at the version of the latest changelog release", () => {
    const changelog = readFileSync(join(root, "CHANGELOG.md"), "utf8");
    const latest = changelog.match(/^## \[(\d+\.\d+\.\d+)\] - \d{4}-\d{2}-\d{2}$/m)?.[1];
    expect(latest).toBeDefined();
    for (const name of ["core", "react", "themes"]) {
      const pkg = JSON.parse(readFileSync(join(packageDir(name), "package.json"), "utf8"));
      expect(pkg.private, name).toBeUndefined();
      expect(pkg.publishConfig, name).toEqual({ access: "public" });
      expect(pkg.version, name).toBe(latest);
    }
    // pnpm publish turns this into the exact version of the release.
    expect(manifest("react").dependencies?.["@niano/gridly-core"]).toBe("workspace:*");
  });

  it("never publish the workspace root or the playground", () => {
    for (const path of ["package.json", "apps/playground/package.json"]) {
      expect(JSON.parse(readFileSync(join(root, path), "utf8")).private, path).toBe(true);
    }
  });
});

describe("built packages", () => {
  it("export only the intended runtime API", async () => {
    const react = await import(join(packageDir("react"), "dist/index.js"));
    expect(Object.keys(react).sort()).toEqual(
      [
        "Grid",
        "GridErrorList",
        "defaultLabels",
        "exportCsv",
        "importCsv",
        "csvParsers",
        "useGridForm",
        "useGridServerData",
      ].sort(),
    );
  });

  it("import only packages they declare, and never bundle React", () => {
    for (const name of ["react", "core"]) {
      const { dependencies = {}, peerDependencies = {} } = manifest(name);
      const declared = new Set([...Object.keys(dependencies), ...Object.keys(peerDependencies)]);
      const dist = join(packageDir(name), "dist");
      const files = [...filesUnder(dist, ".js"), ...filesUnder(dist, ".d.ts")];
      expect(files.length).toBeGreaterThan(0);
      for (const file of files) {
        for (const imported of importedPackages(file)) {
          if (imported === "react" || imported === "react-dom") continue;
          expect(declared.has(imported), `${relative(root, file)} imports ${imported}`).toBe(true);
        }
        // Only an import of React, never a copy of it.
        expect(readFileSync(file, "utf8")).not.toMatch(/react\.production|__SECRET_INTERNALS/);
      }
    }
    // React itself is imported, so it must be declared as a peer.
    expect(manifest("react").peerDependencies).toHaveProperty("react");
  });

  it("never import zod from dist: schemas are matched by shape, so Zod is optional", () => {
    for (const name of ["react", "core"]) {
      const dist = join(packageDir(name), "dist");
      for (const file of [...filesUnder(dist, ".js"), ...filesUnder(dist, ".d.ts")]) {
        expect(importedPackages(file), relative(root, file)).not.toContain("zod");
        expect(readFileSync(file, "utf8"), relative(root, file)).not.toMatch(/["']zod["']/);
      }
    }
  });

  it("keep the doc comment of each type on that type", () => {
    const file = join(packageDir("react"), "dist", "components", "types.d.ts");
    const source = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.ES2022);
    const comment = (name: string) => {
      const found = source.statements.find(
        (node): node is ts.InterfaceDeclaration =>
          ts.isInterfaceDeclaration(node) && node.name.text === name,
      );
      const ranges = ts.getLeadingCommentRanges(source.text, found!.pos) ?? [];
      return ranges.map(({ pos, end }) => source.text.slice(pos, end));
    };
    expect(comment("GridColumnMeta")).toEqual([expect.stringContaining("column metadata")]);
    expect(comment("GridUniqueOptions")).toEqual([expect.stringContaining("options of `unique`")]);
  });

  it("contain no test or test-helper files", () => {
    const names = filesUnder(join(packageDir("react"), "dist"), ".js").map((file) =>
      relative(packageDir("react"), file).replaceAll("\\", "/"),
    );
    expect(names.filter((name) => /\.test\.|^dist\/testing\//.test(name))).toEqual([]);
  });
});

// Resolves through the playground's node_modules and skips the library check, so it proves
// resolution and real types, not that every declaration compiles. `pnpm consumer`
// (scripts/consumer-fixture.mjs, GRID-029) covers both from the packed tarballs.
describe("a consumer TypeScript project", () => {
  it("resolves the declarations under strict ESM resolution and sees real types", () => {
    const consumer = join(root, "apps", "playground", "consumer-check.mts").replaceAll("\\", "/");
    const source = `
import { Grid, useGridForm, exportCsv, type GridColumnDef } from "@niano/gridly";

type Row = { id: string; name: string };
const columns: GridColumnDef<Row>[] = [{ id: "name", header: "Name", editable: true }];

export function Check() {
  const form = useGridForm({ initialData: [] as Row[], columns, getRowId: (row) => row.id });
  const csv: string = exportCsv([] as Row[], columns);
  void csv;
  return Grid(form.gridProps);
}

// Types must be real: a wrong prop has to be an error, not silently any.
// @ts-expect-error unknown prop
export const wrong = Grid({ data: [] as Row[], columns, nope: true });
`;
    const options: ts.CompilerOptions = {
      module: ts.ModuleKind.NodeNext,
      moduleResolution: ts.ModuleResolutionKind.NodeNext,
      target: ts.ScriptTarget.ES2022,
      strict: true,
      noEmit: true,
      skipLibCheck: true,
      types: [],
    };
    const host = ts.createCompilerHost(options);
    const original = host.getSourceFile.bind(host);
    host.getSourceFile = (name, languageVersion, ...rest) =>
      name === consumer
        ? ts.createSourceFile(name, source, languageVersion)
        : original(name, languageVersion, ...rest);
    const fileExists = host.fileExists.bind(host);
    host.fileExists = (name) => name === consumer || fileExists(name);
    const program = ts.createProgram([consumer], options, host);
    const diagnostics = ts
      .getPreEmitDiagnostics(program)
      .map((d) => ts.flattenDiagnosticMessageText(d.messageText, "\n"));
    expect(diagnostics).toEqual([]);
  });
});
