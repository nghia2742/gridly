import { parseCsv, serializeCsv } from "@niano/gridly-core";
import type { ReactNode } from "react";
import { FileList } from "../components/FileList.js";
import type { GridColumnMeta, GridFile, GridFileSettings } from "../components/types.js";
import { FileCellEditor } from "./editors.js";
import { entriesOf, fileName, fileNames, isFile, safeFileUrl } from "./files.js";
import { describeValue, type CellLabels } from "./messages.js";
import { settingsOf } from "./settings.js";
import { plainText, type CellType, type ParsedText } from "./types.js";

/** One address, or several with commas, quoted as in CSV where an address holds one. */
function parse(text: string, labels: CellLabels): ParsedText {
  const urls = parseCsv(text)
    .flat()
    .map((url) => url.trim())
    .filter((url) => url !== "");
  return urls.every(safeFileUrl)
    ? { ok: true, value: urls.map((url): GridFile => ({ name: fileName(url), url })) }
    : { ok: false, message: labels.invalidFile };
}

function show(value: unknown, column: GridColumnMeta | undefined): ReactNode {
  if (!Array.isArray(value)) return plainText(value);
  const { display } = settingsOf<GridFileSettings>(column);
  return <FileList files={entriesOf(value)} thumbnails={display === "thumbnail"} />;
}

const urlsOf = (value: unknown) => entriesOf(value).map((file) => file.url);

/** A list of files, each a name and an address. The app uploads them. */
export const fileType: CellType = {
  valueKind: "text",
  parse: (text, _column, _source, labels) => parse(text, labels),
  format: show,
  toText: (value) => (Array.isArray(value) ? serializeCsv([urlsOf(value)]) : plainText(value)),
  validate: (value, column, labels) => {
    if (value === "" || value == null) return null;
    if (!Array.isArray(value)) {
      return typeof value === "string"
        ? labels.invalidFile
        : labels.invalidType("array", describeValue(value));
    }
    if (!value.every(isFile)) return labels.invalidFile;
    const { maxFiles } = settingsOf<GridFileSettings>(column);
    return maxFiles !== undefined && value.length > maxFiles
      ? labels.tooManyFiles(maxFiles)
      : null;
  },
  empty: () => [],
  // The same files are the same value, whatever they are called.
  equals: (a, b) =>
    Object.is(a, b) ||
    ((a === "" || a == null || Array.isArray(a)) &&
      (b === "" || b == null || Array.isArray(b)) &&
      urlsOf(a).join("\n") === urlsOf(b).join("\n")),
  sortText: fileNames,
  Editor: FileCellEditor,
  opensByTyping: () => false,
  togglesWithSpace: false,
  textIsUnread: true,
};
