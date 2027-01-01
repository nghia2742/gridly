/** What the playground lets people switch; every value is kept in the address. */
export interface PlaygroundSettings {
  rows: number;
  /** The 12 people columns; above that, number columns follow them. */
  columns: number;
  // Column features, applied to every column.
  editable: boolean;
  sortable: boolean;
  filterable: boolean;
  pinnable: boolean;
  resizable: boolean;
  reorderable: boolean;
  hideable: boolean;
  // Features of the whole grid.
  /** Row menu, Add row, and paste past the last row. */
  rowActions: boolean;
  find: boolean;
  selectRows: boolean;
  totals: boolean;
  pages: boolean;
  // Grid.
  rowHeight: number;
  overscan: number;
  /** "auto" leaves the prop out: on from 30 shown columns. */
  columnVirtualization: "auto" | "on" | "off";
  columnOverscan: number;
  /** "fit" ends the table where the window does; "400" is the grid's own 400 px. */
  height: "fit" | "400" | "60vh" | "80vh";
  theme: "default" | "custom";
  // Panels.
  inspector: boolean;
  csv: boolean;
  /** The code in place of the table. */
  code: boolean;
  // What the form pretends the server does.
  asyncEmail: boolean;
  latency: number;
  failRate: number;
  serverErrors: boolean;
  submitFails: boolean;
}

export const defaultSettings: PlaygroundSettings = {
  rows: 10_000,
  columns: 12,
  editable: true,
  sortable: true,
  filterable: true,
  pinnable: true,
  resizable: true,
  reorderable: true,
  hideable: true,
  rowActions: true,
  find: true,
  selectRows: true,
  totals: false,
  pages: false,
  rowHeight: 35,
  overscan: 5,
  columnVirtualization: "auto",
  columnOverscan: 3,
  height: "fit",
  theme: "default",
  inspector: true,
  csv: true,
  code: false,
  asyncEmail: true,
  latency: 800,
  failRate: 0,
  serverErrors: true,
  submitFails: false,
};

export const rowCounts = [100, 1_000, 10_000, 100_000, 1_000_000] as const;
export const columnCounts = [12, 30, 120, 300] as const;
export const rowHeights = [28, 35, 44] as const;
export const overscans = [2, 5, 20] as const;
export const columnVirtualizations = ["auto", "on", "off"] as const;
export const columnOverscans = [1, 3, 10] as const;
export const heights = ["fit", "400", "60vh", "80vh"] as const;
export const latencies = [200, 800, 2_000] as const;
export const failRates = [0, 20, 50] as const;

/** Whether the grid mounts only the columns in view: on "auto" it does from 30 columns. */
export const columnsAreVirtual = ({ columnVirtualization, columns }: PlaygroundSettings) =>
  columnVirtualization === "on" || (columnVirtualization === "auto" && columns >= 30);

export type BooleanSetting = {
  [Key in keyof PlaygroundSettings]: PlaygroundSettings[Key] extends boolean ? Key : never;
}[keyof PlaygroundSettings];

export const columnFeatures: Array<[BooleanSetting, string]> = [
  ["editable", "Edit and paste"],
  ["sortable", "Sort"],
  ["filterable", "Filter"],
  ["pinnable", "Pin"],
  ["resizable", "Resize"],
  ["reorderable", "Move"],
  ["hideable", "Hide"],
];

/** The switches of the whole grid, above those of the columns. */
export const gridFeatures: Array<[BooleanSetting, string, string]> = [
  ["rowActions", "Add rows", "or right-click a cell"],
  ["find", "Find", "Ctrl/Cmd+F"],
  ["selectRows", "Select rows", "tick to delete"],
  ["totals", "Totals", "score and salary"],
  ["pages", "Pages", "50 rows each"],
  ["csv", "CSV", "import and export"],
  ["inspector", "State", "shown under the table"],
];

const choices: Partial<Record<keyof PlaygroundSettings, readonly (number | string)[]>> = {
  rows: rowCounts,
  columns: columnCounts,
  rowHeight: rowHeights,
  overscan: overscans,
  columnVirtualization: columnVirtualizations,
  columnOverscan: columnOverscans,
  height: heights,
  latency: latencies,
  failRate: failRates,
  theme: ["default", "custom"],
};

/** Reads settings from a query string; unknown or invalid values keep their default. */
export function readSettings(search: string): PlaygroundSettings {
  const params = new URLSearchParams(search);
  const settings: Record<string, unknown> = { ...defaultSettings };
  for (const key of Object.keys(defaultSettings) as Array<keyof PlaygroundSettings>) {
    const raw = params.get(key);
    if (raw === null) continue;
    const fallback = defaultSettings[key];
    if (typeof fallback === "boolean") {
      if (raw === "1" || raw === "0") settings[key] = raw === "1";
      continue;
    }
    const value = typeof fallback === "number" ? Number(raw) : raw;
    if (choices[key]?.includes(value)) settings[key] = value;
  }
  return settings as unknown as PlaygroundSettings;
}

/** Writes only the settings that differ from the defaults, so a plain link stays plain. */
export function writeSettings(settings: PlaygroundSettings): string {
  const params = new URLSearchParams();
  for (const key of Object.keys(defaultSettings) as Array<keyof PlaygroundSettings>) {
    const value = settings[key];
    if (value === defaultSettings[key]) continue;
    params.set(key, typeof value === "boolean" ? (value ? "1" : "0") : String(value));
  }
  const query = params.toString();
  return query === "" ? "" : `?${query}`;
}

/** The height the code for a setup asks the grid for. "fit" belongs to this page, not to the grid. */
export const codeHeight = ({ height }: PlaygroundSettings) => (height === "fit" ? "400" : height);
