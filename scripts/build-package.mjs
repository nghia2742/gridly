/**
 * Builds the package in the current folder into an empty `dist/`: JavaScript without
 * comments, and declarations with their doc comments, only those that `index.d.ts`
 * reaches. No source maps: the sources they would name are not published.
 */
/* global process */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";

const tsc = createRequire(import.meta.url).resolve("typescript/bin/tsc");
const compile = (...args) =>
  execFileSync(process.execPath, [tsc, "-p", "tsconfig.build.json", ...args], {
    stdio: "inherit",
  });

const dist = resolve("dist");
// A file left from a deleted source would be published.
rmSync(dist, { recursive: true, force: true });
compile("--removeComments", "--declaration", "false");
compile("--emitDeclarationOnly");

/** The declarations of internal modules serve nobody: no export map leads to them. */
const reached = new Set();
const queue = [join(dist, "index.d.ts")];
while (queue.length > 0) {
  const file = queue.pop();
  if (reached.has(file)) continue;
  reached.add(file);
  const code = readFileSync(file, "utf8").replace(/\/\*[^]*?\*\//g, "");
  for (const [, path] of code.matchAll(/(?:from\s+|import\(\s*)["'](\.[^"']+)\.js["']/g)) {
    const target = join(dirname(file), `${path}.d.ts`);
    if (!existsSync(target)) throw new Error(`${file} imports ${path}, which has no declarations`);
    queue.push(target);
  }
}
for (const name of readdirSync(dist, { recursive: true })) {
  const file = join(dist, name);
  if (file.endsWith(".d.ts") && !reached.has(file)) rmSync(file);
}
