import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";

// GRID-030: the install and usage guide a new developer follows has to stay true.
const root = process.cwd();
const read = (path: string) => readFileSync(join(root, path), "utf8");

/** Relative Markdown link targets in a file, without their #fragment. */
function relativeLinks(file: string): string[] {
  const links = [...read(file).matchAll(/\]\(([^)\s]+)\)/g)].map((match) => match[1] ?? "");
  return links
    .filter((href) => !/^(https?:|mailto:|#)/.test(href))
    .map((href) => href.split("#")[0] ?? "")
    .filter((href) => href !== "");
}

describe("documentation contract", () => {
  it.each([
    "README.md",
    "CONTRIBUTING.md",
    "CHANGELOG.md",
    "docs/RELEASE.md",
    "docs/ARCHITECTURE.md",
  ])("%s links only to files that exist", (file) => {
    const missing = relativeLinks(file).filter(
      (href) => !existsSync(join(root, dirname(file), href)),
    );
    expect(missing).toEqual([]);
  });

  // npmjs.com shows these files, where a path relative to the repository leads nowhere.
  it.each(["react", "core", "themes"])("the npm README of %s has no relative links", (name) => {
    expect(relativeLinks(`packages/${name}/README.md`)).toEqual([]);
  });

  it("README names the React version the packages declare as peers", () => {
    const peers = JSON.parse(read("packages/react/package.json")).peerDependencies;
    const readme = read("README.md");
    expect(peers.react).toBe("^18.0.0 || ^19.0.0");
    expect(peers["react-dom"]).toBe("^18.0.0 || ^19.0.0");
    expect(readme).toContain("React 18 or 19");
    expect(readme).toContain("`^18.0.0 \\|\\| ^19.0.0`");
  });

  it("README covers install, quick start, supported environments and known limitations", () => {
    const headings = [...read("README.md").matchAll(/^## (.+)$/gm)].map((match) => match[1]);
    expect(headings).toEqual(
      expect.arrayContaining([
        "Quick start",
        "Documentation",
        "Supported environments",
        "Known limitations",
      ]),
    );
  });

  it.each([
    "README.md",
    "packages/react/README.md",
    "packages/core/README.md",
    "packages/themes/README.md",
  ])("%s imports only real entry points", (file) => {
    const readme = read(file);
    const folders: Record<string, string> = {
      "@niano/gridly": "react",
      "@niano/gridly-core": "core",
      "@niano/gridly-themes": "themes",
    };
    const exportsOf = (name: string) =>
      Object.keys(JSON.parse(read(`packages/${folders[name]}/package.json`)).exports);
    for (const [, pkg, subpath] of readme.matchAll(
      /(?:from|import) "(@niano\/[\w-]+)(\/[^"]+)?"/g,
    )) {
      if (pkg) expect(folders[pkg], pkg).toBeDefined();
      if (pkg) expect(exportsOf(pkg)).toContain(subpath ? `.${subpath}` : ".");
    }
    if (file !== "packages/core/README.md") {
      expect(readme).toContain('import "@niano/gridly-themes/styles.css"');
    }
  });

  it("the changelog has an Unreleased section", () => {
    expect(read("CHANGELOG.md")).toMatch(/^## \[Unreleased\]$/m);
  });

  it("the playground deploys to Vercel with the packages built first", () => {
    const vercel = JSON.parse(read("apps/playground/vercel.json"));
    expect(vercel.framework).toBe("nextjs");
    expect(vercel.buildCommand).toMatch(/packages\/\*.*run build.*playground.*build/);
  });

  it("Vercel builds when it cannot compare with the last deployed commit", () => {
    const vercel = JSON.parse(read("apps/playground/vercel.json"));
    // git exits with 128 for an unknown commit; Vercel builds only on 1 and fails on the rest.
    expect(vercel.ignoreCommand).toMatch(/^git diff --quiet .* \|\| exit 1$/);
  });

  it("every branch deploys to Vercel", () => {
    const vercel = JSON.parse(read("apps/playground/vercel.json"));
    // Vercel deploys every branch unless `git.deploymentEnabled` turns some off.
    expect(vercel.git?.deploymentEnabled).toBeUndefined();
  });
});
