/**
 * Framework-independent CSV parsing and serialization for import/export.
 *
 * Field separator: comma. Row separator: LF. CRLF and lone CR are normalized to
 * LF before parsing so payloads from any platform parse the same.
 *
 * Quoting (RFC 4180-style, minimal): a field that starts with a double quote is
 * read as quoted. Inside quotes, comma and LF are literal, and a doubled quote
 * ("") is one literal quote. After the closing quote the field ends at the
 * next comma or LF; remaining characters until the separator append literally.
 *
 * Limitations (documented, tested): an unterminated quote consumes the rest of
 * the input as field content; a quote that is not the first character of a
 * field is literal; rows may be ragged and parse without error (validation
 * against a column count belongs to the caller); trailing empty rows are not
 * representable because a single trailing LF is stripped on parse; a leading
 * UTF-8 BOM is stripped; CR inside quoted fields normalizes to LF like every
 * other CR (platform normalization runs before parsing), so fields containing
 * CR do not round-trip byte-identically; a zero-field row serializes as an
 * empty line and re-parses as one empty field. This is a basic dialect, not
 * full Excel compatibility: no formulas, no type inference, no workbook
 * semantics.
 */

/** One parsed CSV document: rows of fields. Rows may be ragged. */
export type CsvDocument = string[][];

const COMMA = ",";
const LF = "\n";
const CR = "\r";
const QUOTE = '"';

function normalizeNewlines(text: string): string {
  return text.replace(/\r\n/g, LF).replace(/\r/g, LF);
}

/** True when a field must be quoted on serialize. */
function needsQuoting(field: string): boolean {
  return (
    field.includes(COMMA) ||
    field.includes(LF) ||
    field.includes(CR) ||
    field.includes(QUOTE) ||
    field !== field.trim()
  );
}

/**
 * Parses CSV text into rows of fields.
 *
 * - A single trailing LF does not produce an extra empty row; further empty
 *   lines each yield one row with one empty field.
 * - Empty text yields zero rows; a lone LF yields one row with one empty field.
 * - Empty cells between commas are preserved as empty strings.
 * - Malformed input is deterministic: unterminated quotes consume the rest of
 *   the input; stray quotes mid-field are literal.
 */
export function parseCsv(text: string): CsvDocument {
  if (text.length === 0) return [];
  // Strip a leading UTF-8 BOM (U+FEFF) so Excel-style "CSV UTF-8" exports do
  // not pollute the first header or data cell.
  const withoutBom = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const normalized = normalizeNewlines(withoutBom);
  const body = normalized.endsWith(LF) ? normalized.slice(0, -1) : normalized;
  if (body.length === 0) return [[""]];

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
    if (char === COMMA) {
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
 * Serializes rectangular cell data to CSV.
 *
 * Fields containing comma, LF, CR, a double quote, or leading/trailing
 * whitespace are wrapped in double quotes with inner quotes doubled; other
 * fields serialize verbatim. Rows join fields with commas and rows with LF,
 * without a trailing LF. parseCsv(serializeCsv(x)) round-trips supported
 * values; unsupported shapes (see limitations) are escaped so they re-parse
 * to the same fields.
 */
export function serializeCsv(rows: CsvDocument): string {
  const lines = rows.map((row) =>
    row
      .map((field) => {
        if (!needsQuoting(field)) return field;
        const escaped = field.split(QUOTE).join(QUOTE + QUOTE);
        return QUOTE + escaped + QUOTE;
      })
      .join(COMMA),
  );
  return lines.join(LF);
}
