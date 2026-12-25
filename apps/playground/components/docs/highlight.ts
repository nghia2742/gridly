/*
 * Shiki and its grammars are large. Server components import this file and send only the
 * highlighted text; a client component may only load it with `import()`, when it needs it.
 */
import { createHighlighterCoreSync } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import css from "shiki/langs/css.mjs";
import csv from "shiki/langs/csv.mjs";
import html from "shiki/langs/html.mjs";
import json from "shiki/langs/json.mjs";
import shellscript from "shiki/langs/shellscript.mjs";
import tsx from "shiki/langs/tsx.mjs";
import dracula from "shiki/themes/dracula.mjs";

/** Dracula's comment colour is 3.03:1 on its background; this one is 5.13:1. */
const theme = {
  ...dracula,
  tokenColors: dracula.tokenColors?.map((rule) =>
    rule.scope?.includes("comment")
      ? { ...rule, settings: { ...rule.settings, foreground: "#8B9AC9" } }
      : rule,
  ),
};

const highlighter = createHighlighterCoreSync({
  themes: [theme],
  langs: [tsx, css, csv, html, json, shellscript],
  engine: createJavaScriptRegexEngine(),
});

/** The language of a sample, from the file name shown above it. */
function languageOf(title: string): string {
  if (title === "Terminal") return "shellscript";
  // Tab-separated text has no grammar.
  if (title.includes("tab-separated")) return "text";
  const extension = /\.(css|csv|html|json)$/.exec(title);
  return extension?.[1] ?? "tsx";
}

export interface CodeToken {
  content: string;
  color?: string;
}

/** The tokens of each line. */
export function highlightLines(code: string, title: string): CodeToken[][] {
  return highlighter
    .codeToTokensBase(code, { lang: languageOf(title), theme: "dracula" })
    .map((line) =>
      line.map(({ content, color }) => (color === undefined ? { content } : { content, color })),
    );
}
