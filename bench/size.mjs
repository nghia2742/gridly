/** `pnpm bench:size`: what an app that only shows a grid ships for it, React left out. */
/* global URL, Buffer, console */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { build } from "vite";

const root = fileURLToPath(new URL(".", import.meta.url));
const require = createRequire(import.meta.url);
const kB = (bytes) => (bytes / 1024).toFixed(1);
const row = (name, minified, gzip) => `| ${name} | ${kB(minified)} | ${kB(gzip)} |`;

const lines = ["| Bundle | Minified kB | Gzip kB |", "|---|---|---|"];
for (const name of ["prev", "next", "ag"]) {
  const { output } = await build({
    root,
    configFile: false,
    // The packages' "use client" lines draw a warning each.
    logLevel: "error",
    define: { "process.env.NODE_ENV": '"production"' },
    build: {
      write: false,
      // Not library mode: with `es` output it leaves the whitespace in.
      minify: true,
      rollupOptions: {
        input: `${root}src/size/${name}.ts`,
        preserveEntrySignatures: "strict",
        external: [/^react($|\/)/, /^react-dom($|\/)/, /^zod($|\/)/],
      },
    },
  });
  const code = output.filter((file) => file.type === "chunk").map((file) => file.code);
  const sum = (sizes) => sizes.reduce((total, size) => total + size, 0);
  lines.push(
    row(
      `${name} JS`,
      sum(code.map((text) => Buffer.byteLength(text))),
      sum(code.map((text) => gzipSync(text, { level: 9 }).length)),
    ),
  );
}
// Gridly's styles are a stylesheet of their own; AG Grid's theme is in its JavaScript.
for (const [name, path] of [
  ["prev", "gridly-themes-prev/styles.css"],
  ["next", "@niano/gridly-themes/styles.css"],
]) {
  const css = readFileSync(require.resolve(path));
  lines.push(
    row(`${name} CSS (optional, unminified)`, css.length, gzipSync(css, { level: 9 }).length),
  );
}
console.log(lines.join("\n"));
