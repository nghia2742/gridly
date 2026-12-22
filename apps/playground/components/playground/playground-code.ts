import { columnFeatures, defaultSettings, type PlaygroundSettings } from "./settings";

/** Each line of the column features that differ from Gridly's own defaults. */
function columnOverrides(settings: PlaygroundSettings): string[] {
  return columnFeatures.filter(([key]) => !settings[key]).map(([key]) => `${key}: false`);
}

/** The code a consumer would write for the grid as it is set up now. */
export function playgroundCode(settings: PlaygroundSettings): string {
  const lines: string[] = [];
  lines.push('import { Grid, type GridColumnDef } from "@niano/gridly";', "");

  const extra = settings.columns - 12;
  // The people columns and, above 12, number columns after them.
  const source = extra > 0 ? "allColumns" : "peopleColumns";
  if (extra > 0) {
    lines.push(
      "// Each row needs a value for every column, such as `c13`.",
      "const allColumns: GridColumnDef<Person>[] = [",
      "  ...peopleColumns,",
      `  ...Array.from({ length: ${extra} }, (_, index) => ({`,
      "    id: `c${index + 13}`,",
      "    header: `Column ${index + 13}`,",
      "    width: 110,",
      "    editable: true,",
      "    filterable: true,",
      '    editor: "number" as const,',
      "  })),",
      "];",
      "",
    );
  }

  const overrides = columnOverrides(settings);
  const changesColumns = overrides.length > 0 || (settings.editable && settings.asyncEmail);
  if (changesColumns) {
    const fields = [...overrides];
    lines.push(`const columns: GridColumnDef<Person>[] = ${source}.map((column) => ({`);
    lines.push("  ...column,");
    for (const field of fields) lines.push(`  ${field},`);
    if (settings.editable && settings.asyncEmail) {
      lines.push('  ...(column.id === "email" ? { validateAsync: checkEmails } : {}),');
    }
    lines.push("}));", "");
  } else {
    lines.push(`const columns = ${source};`, "");
  }

  const gridProps: string[] = [];
  if (settings.rowHeight !== defaultSettings.rowHeight) {
    gridProps.push(`rowHeight={${settings.rowHeight}}`);
  }
  if (settings.overscan !== defaultSettings.overscan) {
    gridProps.push(`overscan={${settings.overscan}}`);
  }
  if (settings.columnVirtualization !== "auto") {
    gridProps.push(`columnVirtualization={${settings.columnVirtualization === "on"}}`);
  }
  if (settings.columnOverscan !== defaultSettings.columnOverscan) {
    gridProps.push(`columnOverscan={${settings.columnOverscan}}`);
  }
  if (settings.height !== defaultSettings.height) gridProps.push(`height="${settings.height}"`);
  if (settings.theme === "custom") gridProps.push('className="my-grid-theme"');

  // With an editable column the grid is a form; without one it is a read-only table.
  lines.push(
    "<Grid",
    "  data={people}",
    "  columns={columns}",
    "  getRowId={(row) => row.id}",
    ...(settings.editable ? ["  onSubmit={({ changedRows }) => savePeople(changedRows)}"] : []),
    ...gridProps.map((prop) => `  ${prop}`),
    "/>",
  );
  return lines.join("\n");
}
