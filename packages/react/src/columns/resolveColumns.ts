import type { GridEditorSettings, GridPersonSettings } from "../components/types.js";

/** People as the options of a searchable list, by name. */
function personChoices({ people, display = "both" }: GridPersonSettings) {
  return {
    options: people.map(({ id, name, email, avatar }) => ({
      value: id,
      // Two people of one name are told apart by their address.
      label:
        people.filter((other) => other.name === name).length > 1
          ? `${name} (${email ?? id})`
          : name,
      keywords: email,
      ...(display === "name" ? {} : { face: { name, image: avatar, only: display === "avatar" } }),
    })),
    searchable: true,
  };
}

/** Settings that the column can also give itself; the rest of the grid reads them there. */
const COLUMN_KEYS = ["options", "searchable", "dateOrder", "format"] as const;

function columnKeys(settings: Record<string, unknown>) {
  const found: Record<string, unknown> = {};
  for (const key of COLUMN_KEYS) {
    if (settings[key] !== undefined) found[key] = settings[key];
  }
  // A new value is typed into the search field.
  if (settings.allowNew === true) found.searchable = true;
  return found;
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
export function resolveColumns<C extends Resolvable>(columns: readonly C[], locale?: string): C[] {
  let changed = false;
  const resolved = columns.map((column) => {
    const settings =
      typeof column.editor === "object" ? (column.editor as GridEditorSettings) : null;
    const addLocale = locale !== undefined && column.locale === undefined;
    if (settings === null && !addLocale) return column;
    changed = true;
    if (settings === null) return { ...column, locale };
    const { type, ...rest } = settings;
    const lifted =
      settings.type === "person"
        ? personChoices(settings)
        : columnKeys(type === "number" ? rest : { ...rest, format: undefined });
    return {
      ...column,
      ...lifted,
      ...(addLocale ? { locale } : {}),
      editor: type,
      settings,
    };
  });
  return changed ? resolved : (columns as C[]);
}
