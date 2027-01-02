import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { build } from "vite";
import { describe, expect, it } from "vitest";

/**
 * Size budgets, a little above what the packages weigh now, so that growth is noticed.
 * Needs `pnpm build` first; `pnpm test` does that. Raise a limit only on purpose, in the
 * change that needs it. `pnpm bench:size` prints the sizes.
 */
const root = process.cwd();
const KB = 1024;

/** Gzip kB of what an app ships for one export of `@niano/gridly`, React and Zod left out. */
async function shipped(name: string): Promise<number> {
  const entry = join(root, "packages", "react", "dist", "index.js").replaceAll("\\", "/");
  const result = await build({
    configFile: false,
    logLevel: "error",
    define: { "process.env.NODE_ENV": '"production"' },
    plugins: [
      {
        name: "entry",
        resolveId: (id) => (id === "budget-entry" ? id : undefined),
        load: (id) => (id === "budget-entry" ? `export { ${name} } from "${entry}";` : undefined),
      },
    ],
    build: {
      write: false,
      minify: true,
      rollupOptions: {
        input: "budget-entry",
        preserveEntrySignatures: "strict",
        external: [/^react($|\/)/, /^react-dom($|\/)/, /^zod($|\/)/],
      },
    },
  });
  const { output } = result as Extract<typeof result, { output: unknown }>;
  return output.reduce(
    (total, file) =>
      file.type === "chunk" ? total + gzipSync(file.code, { level: 9 }).length / KB : total,
    0,
  );
}

describe("size budgets", () => {
  it("JavaScript of a grid, gzip", { timeout: 60_000 }, async () => {
    expect(await shipped("Grid")).toBeLessThan(92);
  });

  it(
    "JavaScript of the form hook alone stays far below the grid",
    { timeout: 60_000 },
    async () => {
      expect(await shipped("useGridForm")).toBeLessThan(36);
    },
  );

  it("default stylesheet, gzip", () => {
    const css = readFileSync(join(root, "packages", "themes", "src", "styles.css"));
    expect(gzipSync(css, { level: 9 }).length / KB).toBeLessThan(10.5);
  });

  it.each([
    ["react", 765_000],
    ["core", 76_000],
    ["themes", 70_000],
  ])("unpacked npm package of %s", { timeout: 60_000 }, (name, limit) => {
    const [packed] = JSON.parse(
      execSync("npm pack --dry-run --json --ignore-scripts", {
        cwd: join(root, "packages", name),
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      }),
    ) as Array<{ unpackedSize: number }>;
    expect(packed!.unpackedSize).toBeLessThan(limit);
  });
});
