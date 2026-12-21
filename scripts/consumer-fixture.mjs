/* global process, console */
// GRID-029: install the packed packages into a clean project outside the monorepo and use them
// the way a consumer would. Run it with `pnpm consumer`, which builds the packages first.
//
// The fixture lives in the OS temp folder and is installed with npm, so it cannot pick up the
// workspace, its aliases or its hoisted node_modules. It checks that:
// - the tarballs install on their own (no workspace links, one copy of React);
// - the declarations compile under strict NodeNext and Bundler resolution, without skipLibCheck;
// - @niano/gridly-core imports in plain Node, and @niano/gridly renders on the server;
// - the server markup hydrates in a DOM without a mismatch;
// - @niano/gridly-themes/styles.css resolves through the package exports;
// - Zod is optional: one project installs it and types a Zod 4 `schema`, the other has no Zod at
//   all (npm skips an optional peer), uses `validate` functions, and must still compile, render
//   on the server and hydrate.
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const keep = process.argv.includes("--keep");
const work = mkdtempSync(join(tmpdir(), "gridly-consumer-"));
const packs = join(work, "packs");
mkdirSync(packs);

const isWindows = process.platform === "win32";
// Started through `pnpm consumer`, the environment carries pnpm's npm_config_* settings;
// the fixture's npm must not see them.
const env = Object.fromEntries(
  Object.entries(process.env).filter(([key]) => !/^npm_config_/i.test(key)),
);
function run(command, args, cwd) {
  console.log(`\n> ${command} ${args.join(" ")}`);
  // npm and pnpm are .cmd shims on Windows, which only start through a shell, and the shell
  // splits arguments on spaces (a temp folder under "C:\Users\Jane Doe" has one).
  const quoted = isWindows ? args.map((arg) => (/\s/.test(arg) ? `"${arg}"` : arg)) : args;
  execFileSync(command, quoted, { cwd, env, stdio: "inherit", shell: isWindows });
}
const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
// Folder under packages/ → the name it is published under.
const packageNames = {
  core: "@niano/gridly-core",
  react: "@niano/gridly",
  themes: "@niano/gridly-themes",
};

function consumer(app, tarballs, withZod) {
  mkdirSync(join(app, "src"), { recursive: true });
  const reactPkg = readJson(join(root, "packages", "react", "package.json"));
  const rootPkg = readJson(join(root, "package.json"));
  writeFileSync(
    join(app, "package.json"),
    JSON.stringify(
      {
        name: "gridly-consumer-fixture",
        private: true,
        type: "module",
        dependencies: {
          ...tarballs,
          react: reactPkg.devDependencies.react,
          "react-dom": reactPkg.devDependencies["react-dom"],
          ...(withZod ? { zod: reactPkg.devDependencies.zod } : {}),
        },
        devDependencies: {
          "@types/react": reactPkg.devDependencies["@types/react"],
          "@types/react-dom": reactPkg.devDependencies["@types/react-dom"],
          jsdom: rootPkg.devDependencies.jsdom,
          typescript: rootPkg.devDependencies.typescript,
        },
        // Test the @niano/gridly-core of this checkout, not the one on npm with the same version.
        overrides: { "@niano/gridly-core": "$@niano/gridly-core" },
      },
      null,
      2,
    ),
  );

  const strict = {
    target: "ES2022",
    lib: ["ES2022", "DOM", "DOM.Iterable"],
    jsx: "react-jsx",
    strict: true,
    noUncheckedIndexedAccess: true,
    exactOptionalPropertyTypes: true,
    verbatimModuleSyntax: true,
    skipLibCheck: false,
    types: [],
  };
  writeFileSync(
    join(app, "tsconfig.json"),
    JSON.stringify(
      {
        compilerOptions: {
          ...strict,
          module: "NodeNext",
          moduleResolution: "NodeNext",
          outDir: "out",
        },
        include: ["src"],
      },
      null,
      2,
    ),
  );
  writeFileSync(
    join(app, "tsconfig.bundler.json"),
    JSON.stringify(
      {
        compilerOptions: { ...strict, module: "ESNext", moduleResolution: "Bundler", noEmit: true },
        include: ["src", "bundler"],
      },
      null,
      2,
    ),
  );

  writeFileSync(
    join(app, "src", "app.tsx"),
    `${withZod ? 'import { z } from "zod";\n' : ""}import { Grid, GridErrorList, exportCsv, useGridForm, type GridColumnDef } from "@niano/gridly";
import { parseCsv } from "@niano/gridly-core";

export type Product = { id: string; name: string; price: number };

export const products: Product[] = [
  { id: "p1", name: "Alpha", price: 10 },
  { id: "p2", name: "Beta", price: 20 },
];

export const columns: GridColumnDef<Product>[] = [
  { id: "name", header: "Product" },
  { id: "price", header: "Price", editable: true, ${
    withZod
      ? 'schema: z.number().min(1, "Price must be 1 or more")'
      : 'validate: (value) => (typeof value === "number" && value >= 1 ? null : "Price must be 1 or more")'
  } },
];

export function ProductTable({ initial }: { initial: Product[] }) {
  return (
    <Grid
      data={initial}
      columns={columns}
      getRowId={(product) => product.id}
      onSubmit={({ changedRows }) => void changedRows}
    />
  );
}

export function ManagedTable({ initial }: { initial: Product[] }) {
  const form = useGridForm({ initialData: initial, columns, getRowId: (row) => row.id });
  return (
    <>
      <GridErrorList form={form} />
      <Grid {...form.gridProps} />
    </>
  );
}

export function roundTrip(): string[][] {
  return parseCsv(exportCsv(products, columns));
}

// The declarations must be real types, not any.
// @ts-expect-error a prop Grid does not have
export const wrongProp = <Grid data={products} columns={columns} nope />;
// @ts-expect-error a schema needs safeParse
export const wrongSchema: GridColumnDef<Product> = { id: "name", header: "Name", schema: 5 };
// @ts-expect-error getRowId receives a Product
export const wrongRow = <Grid data={products} columns={columns} getRowId={(row) => row.missing} />;
`,
  );
  mkdirSync(join(app, "bundler"));
  // A bundler resolves the stylesheet through the exports map; this only has to type-check.
  writeFileSync(
    join(app, "bundler", "entry.ts"),
    `import "@niano/gridly-themes/styles.css";\nimport "@niano/gridly-themes/shadcn.css";\nexport { ProductTable } from "../src/app.js";\n`,
  );

  writeFileSync(
    join(app, "check.mjs"),
    `import assert from "node:assert/strict";
import { existsSync, lstatSync, readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

// Plain Node first, before any DOM global exists.
assert.equal(typeof window, "undefined");
const core = await import("@niano/gridly-core");
assert.deepEqual(core.parseCsv("a,b\\n1,2"), [["a", "b"], ["1", "2"]]);

const { createElement } = await import("react");
const { renderToString } = await import("react-dom/server");
const { ProductTable, ManagedTable, products, roundTrip } = await import("./out/app.js");
assert.deepEqual(roundTrip()[1], ["Alpha", "10"]);

const html = renderToString(createElement(ProductTable, { initial: products }));
for (const text of ["Product", "Price", "Alpha", "Beta", "gridly-grid"]) {
  assert.ok(html.includes(text), "server markup is missing " + text);
}
assert.ok(renderToString(createElement(ManagedTable, { initial: products })).includes("Beta"));
console.log("server render: ok");

const css = fileURLToPath(import.meta.resolve("@niano/gridly-themes/styles.css"));
assert.match(readFileSync(css, "utf8"), /\\.gridly-grid/);
const shadcn = fileURLToPath(import.meta.resolve("@niano/gridly-themes/shadcn.css"));
assert.match(readFileSync(shadcn, "utf8"), /--gridly-color-bg: var\\(--background\\)/);
console.log("stylesheet export: ok");

// Installed from tarballs, not linked from a workspace, with one copy of React.
for (const name of ["@niano/gridly-core", "@niano/gridly", "@niano/gridly-themes"]) {
  assert.equal(lstatSync("node_modules/" + name).isSymbolicLink(), false, name + " is a link");
}
const fromGridly = createRequire(realpathSync("node_modules/@niano/gridly/package.json"));
const fromApp = createRequire(import.meta.url);
assert.equal(fromGridly.resolve("react"), fromApp.resolve("react"), "two copies of React");
assert.equal(existsSync("node_modules/@niano/gridly/node_modules/react"), false);
console.log("install shape: ok");

// Hydrate the server markup in a DOM.
const { JSDOM } = await import("jsdom");
const dom = new JSDOM("<!doctype html><html><body><div id=root>" + html + "</div></body></html>", { pretendToBeVisual: true });
for (const key of ["window", "document", "navigator", "HTMLElement", "Node", "Element", "getComputedStyle", "requestAnimationFrame", "cancelAnimationFrame", "MutationObserver"]) {
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: key === "window" ? dom.window : dom.window[key] });
}
// jsdom has no layout: give the scroll container a size so the virtualizer keeps rows.
for (const [key, value] of [["clientHeight", 400], ["clientWidth", 800]]) {
  Object.defineProperty(dom.window.HTMLElement.prototype, key, { configurable: true, get: () => value });
}
const failures = [];
const consoleError = console.error;
console.error = (...args) => failures.push(args.map(String).join(" "));
const { hydrateRoot } = await import("react-dom/client");
const { act } = await import("react");
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const container = document.getElementById("root");
let root;
await act(async () => {
  root = hydrateRoot(container, createElement(ProductTable, { initial: products }), {
    onRecoverableError: (error) => failures.push(String(error)),
  });
});
console.error = consoleError;
assert.deepEqual(failures, [], "hydration reported errors");
assert.ok(container.querySelector(".gridly-grid"), "grid is gone after hydration");
assert.ok(container.textContent.includes("Alpha"));
await act(async () => root.unmount());
console.log("hydration: ok");
`,
  );

  // 3. Install with npm, so nothing of the pnpm workspace takes part.
  run("npm", ["install", "--no-audit", "--no-fund", "--ignore-scripts"], app);
  // Zod is an optional peer: npm installs it only when the app asks for it.
  if (existsSync(join(app, "node_modules", "zod")) !== withZod) {
    throw new Error(
      `zod is ${withZod ? "missing" : "installed"} in the project ${withZod ? "with" : "without"} Zod`,
    );
  }
  // 4. Compile, then use what was compiled.
  run("npx", ["tsc", "-p", "tsconfig.json"], app);
  run("npx", ["tsc", "-p", "tsconfig.bundler.json"], app);
  if (!existsSync(join(app, "out", "app.js"))) throw new Error("tsc emitted no out/app.js");
  run("node", ["check.mjs"], app);
}

try {
  // 1. Pack. pnpm rewrites `workspace:*` to the version, as it would when publishing.
  const tarballs = {};
  for (const name of ["core", "react", "themes"]) {
    const before = new Set(readdirSync(packs));
    run("pnpm", ["pack", "--pack-destination", packs], join(root, "packages", name));
    const [file] = readdirSync(packs).filter((entry) => !before.has(entry));
    if (!file) throw new Error(`pnpm pack wrote no tarball for ${packageNames[name]}`);
    tarballs[packageNames[name]] = `file:${join(packs, file).replaceAll("\\", "/")}`;
  }

  // 2. Two consumer projects pinned to the versions the repo tests with.
  for (const withZod of [true, false]) {
    console.log(`\n=== Consumer project ${withZod ? "with" : "without"} Zod ===`);
    consumer(join(work, withZod ? "app-zod" : "app-no-zod"), tarballs, withZod);
  }

  console.log(`\nConsumer fixture passed (${pathToFileURL(work).href}).`);
} finally {
  if (keep) console.log(`Kept ${work}`);
  else rmSync(work, { recursive: true, force: true });
}
