import type { GridColumnMeta, GridEmailSettings, GridLinkSettings } from "../components/types.js";
import { settingsOf } from "./settings.js";
import { CellLink } from "../components/CellLink.js";
import { EmailCellEditor, LinkCellEditor } from "./editors.js";
import { emailHref, linkHref } from "./links.js";
import { describeValue, type CellLabels } from "./messages.js";
import { textType } from "./text.js";
import { plainText, type CellType } from "./types.js";

function addressType(
  hrefOf: (value: unknown) => string | undefined,
  message: (labels: CellLabels) => string,
  Editor: CellType["Editor"],
  /** A rule of the column's settings, for an address that is one. */
  rule: (value: string, column: GridColumnMeta | undefined, labels: CellLabels) => string | null,
  shown: (value: string, href: string, column: GridColumnMeta | undefined) => string,
): CellType {
  return {
    ...textType,
    parse: (text) => ({ ok: true, value: text.trim() }),
    format: (value, column, labels) => {
      const href = hrefOf(value);
      // Anything that is not a safe address stays text.
      if (href === undefined) return plainText(value);
      const text = shown(plainText(value), href, column);
      return <CellLink href={href} text={text} hint={labels.cells.openLink} />;
    },
    validate: (value, column, labels) => {
      if (value === "" || value == null) return null;
      if (typeof value !== "string") return labels.invalidType("string", describeValue(value));
      return hrefOf(value) === undefined ? message(labels) : rule(value, column, labels);
    },
    Editor,
  };
}

export const linkType = addressType(
  linkHref,
  (labels) => labels.invalidLink,
  LinkCellEditor,
  () => null,
  (value, href, column) =>
    settingsOf<GridLinkSettings>(column).display === "domain"
      ? new URL(href).hostname.replace(/^www\./, "")
      : value,
);

export const emailType = addressType(
  emailHref,
  (labels) => labels.invalidEmail,
  EmailCellEditor,
  (value, column, labels) => {
    const { domains } = settingsOf<GridEmailSettings>(column);
    const domain = value.slice(value.lastIndexOf("@") + 1).toLowerCase();
    return domains === undefined ||
      domains.length === 0 ||
      domains.some((allowed) => allowed.toLowerCase() === domain)
      ? null
      : labels.wrongDomain(domains.join(", "));
  },
  (value) => value,
);
