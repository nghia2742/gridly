/** The columns with the table's `locale` filled in; a column's own `locale` wins. */
export function withLocale<C extends { locale?: string }>(
  columns: readonly C[],
  locale: string | undefined,
): C[] {
  if (locale === undefined) return columns as C[];
  return columns.map((column) => (column.locale === undefined ? { ...column, locale } : column));
}
