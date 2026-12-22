/*
 * Server only: import this from server components, or Shiki and its grammars
 * end up in the browser bundle. Client components use `LiveCodeBlock`.
 */
import { createHighlighterCoreSync, type ThemeRegistrationRaw } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import css from "shiki/langs/css.mjs";
import html from "shiki/langs/html.mjs";
import shellscript from "shiki/langs/shellscript.mjs";
import tsx from "shiki/langs/tsx.mjs";

/** The colors sit on --ink, which is dark in both modes. */
const theme: ThemeRegistrationRaw = {
  name: "gridly",
  type: "dark",
  colors: { "editor.foreground": "#efefec", "editor.background": "#1c1c1c" },
  settings: [
    { settings: { foreground: "#efefec" } },
    { scope: ["comment", "punctuation.definition.comment"], settings: { foreground: "#98a1b0" } },
    { scope: ["string", "punctuation.definition.string"], settings: { foreground: "#8fdcb4" } },
    {
      scope: ["keyword", "storage", "constant.language", "support.type.primitive"],
      settings: { foreground: "#a9b4ff" },
    },
    { scope: ["keyword.operator"], settings: { foreground: "#c3c9d4" } },
    { scope: ["constant.numeric", "keyword.other.unit"], settings: { foreground: "#f0c48a" } },
    {
      scope: [
        "entity.name.function",
        "support.function",
        "entity.name.type",
        "support.class.component",
        "entity.name.tag",
        "entity.other.attribute-name.class.css",
      ],
      settings: { foreground: "#8cc4f5" },
    },
    {
      scope: [
        "entity.other.attribute-name",
        "meta.object-literal.key",
        "variable.object.property",
        "support.type.property-name.css",
        "variable.css",
      ],
      settings: { foreground: "#cfdcec" },
    },
  ],
};

const highlighter = createHighlighterCoreSync({
  themes: [theme],
  langs: [tsx, css, html, shellscript],
  engine: createJavaScriptRegexEngine(),
});

/** The language of a sample, from the file name shown above it. */
function languageOf(title: string): string {
  if (title === "Terminal") return "shellscript";
  if (title.endsWith(".css")) return "css";
  if (title.endsWith(".html")) return "html";
  return "tsx";
}

export interface CodeToken {
  content: string;
  color?: string;
}

/** The tokens of each line. */
export function highlightLines(code: string, title: string): CodeToken[][] {
  return highlighter
    .codeToTokensBase(code, { lang: languageOf(title), theme: "gridly" })
    .map((line) =>
      line.map(({ content, color }) => (color === undefined ? { content } : { content, color })),
    );
}
