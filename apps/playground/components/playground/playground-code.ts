import { columnFeatures, defaultSettings, type PlaygroundSettings } from "./settings";

/** Each line of the column features that differ from Gridly's own defaults. */
function columnOverrides(settings: PlaygroundSettings): string[] {
  return columnFeatures.filter(([key]) => !settings[key]).map(([key]) => `${key}: false`);
}

/** The code a consumer would write for the grid as it is set up now. */
export function playgroundCode(settings: PlaygroundSettings): string {
  const lines: string[] = [];
  const imports = settings.form ? "Grid, GridErrorList, useGridForm" : "Grid";
  lines.push(`import { ${imports}, type GridColumnDef } from "@gridly/react";`, "");

  const overrides = columnOverrides(settings);
  const changesColumns = overrides.length > 0 || (settings.form && settings.asyncEmail);
  if (changesColumns) {
    const fields = [...overrides];
    lines.push("const columns: GridColumnDef<Person>[] = peopleColumns.map((column) => ({");
    lines.push("  ...column,");
    for (const field of fields) lines.push(`  ${field},`);
    if (settings.form && settings.asyncEmail) {
      lines.push('  ...(column.id === "email" ? { validateAsync: checkEmails } : {}),');
    }
    lines.push("}));", "");
  } else {
    lines.push("const columns = peopleColumns;", "");
  }

  const gridProps: string[] = [];
  if (settings.rowHeight !== defaultSettings.rowHeight) {
    gridProps.push(`rowHeight={${settings.rowHeight}}`);
  }
  if (settings.overscan !== defaultSettings.overscan) {
    gridProps.push(`overscan={${settings.overscan}}`);
  }
  if (settings.theme === "custom") gridProps.push('className="my-grid-theme"');

  if (settings.form) {
    lines.push(
      "const form = useGridForm({",
      "  initialData: people,",
      "  columns,",
      "  getRowId: (row) => row.id,",
      "  onSubmit: ({ changedRows }) => savePeople(changedRows),",
      "});",
      "",
      "<button onClick={() => form.submit()} disabled={form.isSubmitting}>Save</button>",
      `<Grid {...form.gridProps}${gridProps.map((prop) => ` ${prop}`).join("")} />`,
      "<GridErrorList form={form} />",
    );
  } else {
    lines.push(
      "<Grid",
      "  data={people}",
      "  columns={columns}",
      "  getRowId={(row) => row.id}",
      "  onDataChange={setPeople}",
      ...gridProps.map((prop) => `  ${prop}`),
      "/>",
    );
  }
  return lines.join("\n");
}
