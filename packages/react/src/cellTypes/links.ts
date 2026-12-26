/**
 * Addresses of `link` and `email` cells. The result always starts with
 * `https://`, `http://` or `mailto:` as written here, so a `javascript:` or
 * `data:` address can never reach an `href`.
 */

const HOST = /^[\p{L}\p{N}](?:[\p{L}\p{N}-]*\.)+\p{L}[\p{L}\p{N}-]+(?::\d{1,5})?(?:[/?#]\S*)?$/u;

/** The address to open for a `link` value; undefined when it is not a web address. */
export function linkHref(value: unknown): string | undefined {
  if (typeof value !== "string" || /\s/.test(value)) return undefined;
  const web = /^https?:\/\/[^/]/i.test(value);
  if (!web && !HOST.test(value)) return undefined;
  try {
    const { protocol, href } = new URL(web ? value : `https://${value}`);
    return protocol === "https:" || protocol === "http:" ? href : undefined;
  } catch {
    return undefined;
  }
}

const EMAIL =
  /^([\p{L}\p{N}.!#$%&'*+/=?^_`{|}~-]+)@([\p{L}\p{N}](?:[\p{L}\p{N}-]*\.)+\p{L}[\p{L}\p{N}-]+)$/u;

/** The `mailto:` address of an `email` value; undefined when it is not one email address. */
export function emailHref(value: unknown): string | undefined {
  const match = typeof value === "string" ? EMAIL.exec(value) : null;
  // Encoded, because "?" would start headers such as a hidden copy.
  return match === null ? undefined : `mailto:${encodeURIComponent(match[1] ?? "")}@${match[2]}`;
}
