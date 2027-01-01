import type { GridFile } from "../components/types.js";

/** Addresses a cell may link to: a web page, a path of this site, or a file held by the page. */
// No backslash anywhere: browsers read "/\host" as "//host", which is another site.
const SAFE = /^(?:https?:\/\/(?=[^/])|blob:|\/(?!\/))[^\\\s\p{Cc}]*$/iu;

export const safeFileUrl = (url: unknown): url is string =>
  typeof url === "string" && SAFE.test(url);

export const isFile = (value: unknown): value is GridFile =>
  typeof value === "object" && value !== null && safeFileUrl((value as GridFile).url);

/** The files of a cell; a value that is not a list of files has none. */
export const filesOf = (value: unknown): GridFile[] =>
  Array.isArray(value) ? value.filter(isFile) : [];

/**
 * Everything in a cell with an address, also one that is no link, so that a wrong one stays
 * in sight until it is corrected.
 */
export const entriesOf = (value: unknown): GridFile[] =>
  Array.isArray(value)
    ? value.filter((file): file is GridFile => typeof (file as GridFile | null)?.url === "string")
    : [];

export function fileName(url: string): string {
  const last = url.split(/[?#]/)[0]?.split("/").filter(Boolean).at(-1) ?? url;
  try {
    return decodeURIComponent(last);
  } catch {
    return last;
  }
}

export const nameOf = (file: GridFile): string => file.name || fileName(file.url);

/** The names of the files, for search, sort and filters. */
export const fileNames = (value: unknown): string =>
  entriesOf(value).map(nameOf).join(", ");

/** Whether a file of this name and type is one `accept` takes, as a file input reads it. */
export function accepts(accept: string | undefined, name: string, type: string): boolean {
  if (accept === undefined) return true;
  return accept.split(",").some((entry) => {
    const wanted = entry.trim().toLowerCase();
    if (wanted.startsWith(".")) return name.toLowerCase().endsWith(wanted);
    if (wanted.endsWith("/*")) return type.toLowerCase().startsWith(wanted.slice(0, -1));
    return type.toLowerCase() === wanted;
  });
}
