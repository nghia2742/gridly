/** `pnpm bench:size`: what an app that only shows a grid ships for it, React left out. */
/* global URL, Buffer, console */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import process from "node:process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";
import { build } from "vite";

const root = fileURLToPath(new URL(".", import.meta.url));
const require = createRequire(import.meta.url);
const sum = (sizes) => sizes.reduce((total, size) => total + size, 0);

/** Bytes, minified and gzipped, of each grid's JavaScript and of Gridly's optional styles. */
export async function measureSizes() {
  const sizes = {};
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
    sizes[name] = {
      minified: sum(code.map((text) => Buffer.byteLength(text))),
      gzip: sum(code.map((text) => gzipSync(text, { level: 9 }).length)),
    };
  }
  // Gridly's styles are a stylesheet of their own; AG Grid's theme is in its JavaScript.
  for (const [name, path] of [
    ["prev", "gridly-themes-prev/styles.css"],
    ["next", "@niano/gridly-themes/styles.css"],
  ]) {
    const css = readFileSync(require.resolve(path));
    sizes[`${name}Css`] = { minified: css.length, gzip: gzipSync(css, { level: 9 }).length };
  }
  return sizes;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const sizes = await measureSizes();
  const kB = (bytes) => (bytes / 1024).toFixed(1);
  const row = (name, { minified, gzip }) => `| ${name} | ${kB(minified)} | ${kB(gzip)} |`;
  console.log(
    [
      "| Bundle | Minified kB | Gzip kB |",
      "|---|---|---|",
      ...["prev", "next", "ag"].map((name) => row(`${name} JS`, sizes[name])),
      ...["prev", "next"].map((name) =>
        row(`${name} CSS (optional, unminified)`, sizes[`${name}Css`]),
      ),
    ].join("\n"),
  );
}
