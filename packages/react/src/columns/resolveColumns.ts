import type { GridEditorSettings, GridPersonSettings } from "../components/types.js";

/** People as the options of a searchable list, by name. */
function personChoices({ people, display = "both" }: GridPersonSettings) {
  return {
    options: people.map(({ id, name, avatar }) => ({
      value: id,
      label: name,
      ...(display === "name" ? {} : { face: { image: avatar, only: display === "avatar" } }),
    })),
    searchable: true,
  };
}

interface Resolvable {
  locale?: string;
  editor?: unknown;
}

/**
 * The columns as the rest of the grid reads them: the table's `locale` filled in (a column's
 * own wins), and an `editor` given as an object split into its `type`, kept as `editor`, and its
 * settings, which `settingsOf` returns. A `select`'s settings also fill the column's `options`
 * and `searchable`.
 */
export function resolveColumns<C extends Resolvable>(
  columns: readonly C[],
  locale?: string,
): C[] {
  let changed = false;
  const resolved = columns.map((column) => {
    const settings = typeof column.editor === "object" ? (column.editor as GridEditorSettings) : null;
    const addLocale = locale !== undefined && column.locale === undefined;
    if (settings === null && !addLocale) return column;
    changed = true;
    if (settings === null) return { ...column, locale };
    const { type, ...rest } = settings;
    const choices =
      settings.type === "person"
        ? personChoices(settings)
        : type === "select" || type === "multiselect"
          ? rest
          : {};
    return {
      ...column,
      ...choices,
      ...(addLocale ? { locale } : {}),
      editor: type,
      settings,
    };
  });
  return changed ? resolved : (columns as C[]);
}
