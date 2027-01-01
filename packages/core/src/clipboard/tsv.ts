/**
 * Framework-independent TSV parsing and serialization for clipboard data.
 *
 * Field separator: TAB. Row separator: LF. CRLF and lone CR are normalized to
 * LF before parsing so clipboard payloads from any platform parse the same.
 *
 * Quoting: a field that starts with a double quote is read as quoted. Inside
 * quotes, TAB and LF are literal, and a doubled quote ("") is one literal
 * quote. After the closing quote the field ends at the next TAB or LF;
 * remaining characters until the separator append literally.
 *
 * Limitations (documented, tested): an unterminated quote consumes the rest of
 * the input as field content; a quote that is not the first character of a
 * field is literal; no CSV-style comma semantics; trailing empty rows are not
 * representable because a single trailing LF is stripped on parse (a serialized
 * trailing empty row re-parses without it).
 */

/** One parsed TSV document: rows of fields. Rows may be ragged. */
export type TsvDocument = string[][];

const TAB = "\t";
const LF = "\n";
const CR = "\r";
const QUOTE = '"';

function normalizeNewlines(text: string): string {
  return text.replace(/\r\n/g, LF).replace(/\r/g, LF);
}

/** True when a field must be quoted on serialize. */
function needsQuoting(field: string): boolean {
  return (
    field.includes(TAB) ||
    field.includes(LF) ||
    field.includes(CR) ||
    field.includes(QUOTE) ||
    field !== field.trim()
  );
}

/**
 * Parses TSV text into rows of fields.
 *
 * - A single trailing LF does not produce an extra empty row; further empty
 *   lines each yield one row with one empty field.
 * - Empty text yields zero rows; a lone LF yields one row with one empty field.
 * - Empty cells between tabs are preserved as empty strings.
 * - Malformed input is deterministic: unterminated quotes consume the rest of
 *   the input; stray quotes mid-field are literal.
 */
export function parseTsv(text: string): TsvDocument {
  if (text.length === 0) return [];
  const normalized = normalizeNewlines(text);
  const body = normalized.endsWith(LF) ? normalized.slice(0, -1) : normalized;
  if (body.length === 0) return [[""]];
  // Without a quote there is nothing to read one character at a time, which matters when large.
  if (!body.includes(QUOTE)) return body.split(LF).map((line) => line.split(TAB));

  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  let fieldQuoted = false;

  const endField = () => {
    row.push(field);
    field = "";
    fieldQuoted = false;
  };
  const endRow = () => {
    endField();
    rows.push(row);
    row = [];
  };

  let index = 0;
  while (index < body.length) {
    const char = body[index]!;
    if (inQuotes) {
      if (char === QUOTE) {
        if (body[index + 1] === QUOTE) {
          field += QUOTE;
          index += 2;
          continue;
        }
        inQuotes = false;
        index += 1;
        continue;
      }
      field += char;
      index += 1;
      continue;
    }
    if (char === QUOTE && field.length === 0 && !fieldQuoted) {
      fieldQuoted = true;
      inQuotes = true;
      index += 1;
      continue;
    }
    if (char === TAB) {
      endField();
      index += 1;
      continue;
    }
    if (char === LF) {
      endRow();
      index += 1;
      continue;
    }
    field += char;
    index += 1;
  }
  endRow();
  return rows;
}

/**
 * Serializes rectangular cell data to TSV.
 *
 * Fields containing TAB, LF, CR, a double quote, or leading/trailing
 * whitespace are wrapped in double quotes with inner quotes doubled; other
 * fields serialize verbatim. Rows join fields with TAB and rows with LF,
 * without a trailing LF. parseTsv(serializeTsv(x)) round-trips supported
 * values; unsupported shapes (see limitations) are escaped so they re-parse
 * to the same fields.
 */
export function serializeTsv(rows: TsvDocument): string {
  const lines = rows.map((row) =>
    row
      .map((field) => {
        if (!needsQuoting(field)) return field;
        const escaped = field.split(QUOTE).join(QUOTE + QUOTE);
        return QUOTE + escaped + QUOTE;
      })
      .join(TAB),
  );
  return lines.join(LF);
}
