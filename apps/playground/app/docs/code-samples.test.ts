// The Code tab of every live demo has to compile against the built packages.
import { resolve } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import * as demos from "@/components/demos/demo-code";
import * as validation from "@/components/demos/validation-code";

const APP = resolve("apps/playground");

/** Files that a sample imports from the reader's own app. */
const APP_FILES: Record<string, string> = {
  "my-grid.css": "",
  "columns.tsx": demos.productColumnsCode,
  "check-skus.ts": demos.checkSkusCode,
  "date-editor.tsx": validation.dateEditorCode,
  "styles.d.ts": 'declare module "*.css";',
};

/** Every sample, in a folder of its own so that their names and imports do not meet. */
function sampleFiles() {
  const files = new Map<string, string>();
  const samples = Object.entries({ ...demos, ...validation }).filter(
    (entry): entry is [string, string] =>
      // Whole files only; the others are a part of a file, a style sheet or text to paste.
      /Code$/.test(entry[0]) && typeof entry[1] === "string" && /^("use client"|import )/.test(entry[1]),
  );
  for (const [name, code] of samples) {
    const folder = resolve(APP, ".code-samples", name);
    files.set(resolve(folder, "sample.tsx"), code);
    for (const [file, content] of Object.entries(APP_FILES)) {
      files.set(resolve(folder, file), content);
    }
  }
  return { files, count: samples.length };
}

function typeErrors(files: Map<string, string>): string[] {
  const options: ts.CompilerOptions = {
    strict: true,
    noEmit: true,
    skipLibCheck: true,
    jsx: ts.JsxEmit.ReactJSX,
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    lib: ["lib.es2022.d.ts", "lib.dom.d.ts", "lib.dom.iterable.d.ts"],
    types: [],
  };
  // The samples are only in memory.
  const host = ts.createCompilerHost(options);
  const { fileExists, readFile, directoryExists } = host;
  host.fileExists = (file) => files.has(resolve(file)) || fileExists.call(host, file);
  host.readFile = (file) => files.get(resolve(file)) ?? readFile.call(host, file);
  host.directoryExists = (folder) =>
    folder.includes(".code-samples") || (directoryExists?.call(host, folder) ?? true);
  const program = ts.createProgram([...files.keys()].filter((file) => /tsx?$/.test(file)), options, host);
  return ts.getPreEmitDiagnostics(program).map((diagnostic) => {
    const where = diagnostic.file?.fileName.split(".code-samples/")[1] ?? "";
    return `${where}: ${ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n")}`;
  });
}

describe("the Code tab samples", () => {
  it("compile against the built packages", () => {
    const { files, count } = sampleFiles();
    expect(count).toBeGreaterThan(25);
    expect(typeErrors(files)).toEqual([]);
  }, 30_000);
});
