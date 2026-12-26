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
): CellType {
  return {
    ...textType,
    parse: (text) => ({ ok: true, value: text.trim() }),
    format: (value, _column, labels) => {
      const href = hrefOf(value);
      // Anything that is not a safe address stays text.
      if (href === undefined) return plainText(value);
      return <CellLink href={href} text={plainText(value)} hint={labels.cells.openLink} />;
    },
    validate: (value, _column, labels) => {
      if (value === "" || value == null) return null;
      if (typeof value !== "string") return labels.invalidType("string", describeValue(value));
      return hrefOf(value) === undefined ? message(labels) : null;
    },
    Editor,
  };
}

export const linkType = addressType(linkHref, (labels) => labels.invalidLink, LinkCellEditor);

export const emailType = addressType(emailHref, (labels) => labels.invalidEmail, EmailCellEditor);
