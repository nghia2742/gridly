import {
  columnFeatures,
  columnsAreVirtual,
  defaultSettings,
  type PlaygroundSettings,
} from "./settings";

/** A runnable project: file paths and their text. */
export type ProjectFiles = Record<string, string>;

/**
 * The published API the code is for, by its minor version. The project installs Gridly
 * from npm. 0.1.x has no `height`, `hideable`, `select` or `checkbox` editors and no column
 * virtualization. 0.2.x has no toolbar, rows to add, find, row selection, totals, pages or the
 * newer cell types. `version` is this repository's, raised at release.
 */
type Api = 1 | 2 | 3;

function apiOf(version: string): Api {
  return version.startsWith("0.1.") ? 1 : version.startsWith("0.2.") ? 2 : 3;
}

/** A short note on what the reader changed that the published version cannot show. */
export function stackblitzNote(settings: PlaygroundSettings, version: string): string | null {
  const api = apiOf(version);
  if (api === 3) return null;
  const newer = [
    ...(settings.selectRows ? ["row selection"] : []),
    ...(settings.totals ? ["totals"] : []),
    ...(settings.pages ? ["pages"] : []),
  ];
  if (newer.length > 0) return needs(newer, "0.3.0");
  if (api === 2) return null;
  const lost = [
    ...(settings.height !== defaultSettings.height ? ["height"] : []),
    ...(columnsAreVirtual(settings) ? ["virtual columns"] : []),
  ];
  return lost.length === 0 ? null : needs(lost, "0.2.0");
}

/** "Row selection needs …", but "Totals need …": a plural name or several features. */
function needs(features: string[], version: string): string {
  const one = features.length === 1 && !features[0]!.endsWith("s");
  const names = new Intl.ListFormat("en").format(features);
  return `${sentence(names)} ${one ? "needs" : "need"} Gridly ${version}.`;
}

const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Whether the code lets the user add and delete rows. */
const hasRows = ({ rowActions, editable }: PlaygroundSettings, api: Api) =>
  rowActions && editable && api === 3;

// The boilerplate is the same as in examples/stackblitz; a test compares them.

const indexHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Gridly example</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`;

const viteConfig = `import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({ plugins: [react()] });
`;

const tsconfig = `{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "jsx": "react-jsx",
    "strict": true,
    "skipLibCheck": true,
    "noEmit": true
  },
  "include": ["src", "vite.config.ts"]
}
`;

function packageJson(version: string): string {
  const manifest = {
    name: "gridly-playground-setup",
    private: true,
    version: "0.0.0",
    type: "module",
    scripts: { dev: "vite", build: "tsc --noEmit && vite build", preview: "vite preview" },
    dependencies: {
      "@niano/gridly": `^${version}`,
      "@niano/gridly-themes": `^${version}`,
      react: "^19.0.0",
      "react-dom": "^19.0.0",
    },
    devDependencies: {
      "@types/react": "^19.0.0",
      "@types/react-dom": "^19.0.0",
      "@vitejs/plugin-react": "^5.0.0",
      typescript: "^5.9.0",
      vite: "^7.0.0",
    },
  };
  return `${JSON.stringify(manifest, null, 2)}\n`;
}

const mainTsx = `import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
`;

/** The playground's "Custom tokens" theme (app/globals.css), as a class of your own. */
const stylesCss = `/* Gridly is themed with CSS custom properties. Change these and see. */
.my-grid-theme {
  --my-accent: #006d69;
  --gridly-color-bg: #f6fbfb;
  --gridly-color-text: #182b28;
  --gridly-color-muted: #506965;
  --gridly-color-border: #cedfdc;
  --gridly-color-header-bg: #ddf0ed;
  --gridly-color-header-text: #081f1c;
  --gridly-color-row-hover-bg: #e9f5f3;
  --gridly-color-control-bg: #ffffff;
  --gridly-color-control-border: #aabcb9;
  --gridly-spacing-cell-x: 1rem;
  --gridly-spacing-cell-y: 0.5rem;
  --gridly-border-radius: 8px;
  --gridly-color-active-ring: var(--my-accent);
  --gridly-color-fill-handle: var(--my-accent);
  --gridly-color-fill-target-border: var(--my-accent);
  --gridly-focus-ring-color: var(--my-accent);
  --gridly-color-selection-bg: color-mix(in oklab, var(--my-accent) 16%, var(--gridly-color-bg));
  --gridly-color-active-bg: color-mix(in oklab, var(--my-accent) 5%, var(--gridly-color-bg));
  --gridly-color-fill-target-bg: color-mix(in oklab, var(--my-accent) 9%, var(--gridly-color-bg));
}

@media (prefers-color-scheme: dark) {
  .my-grid-theme {
    --my-accent: #5fd0c8;
    --gridly-color-bg: #0f1a19;
    --gridly-color-text: #d8e8e5;
    --gridly-color-muted: #9bb3af;
    --gridly-color-border: #2a3d3a;
    --gridly-color-header-bg: #1a2a28;
    --gridly-color-header-text: #ecf8f6;
    --gridly-color-row-hover-bg: #172423;
    --gridly-color-control-bg: #142120;
    --gridly-color-control-border: #4a625e;
  }
}
`;

/** The rows, made up as in the playground (components/demos/people.tsx). */
function dataTs(settings: PlaygroundSettings, api: Api): string {
  const extra = settings.columns > defaultSettings.columns;
  const count = extra ? "count: number, columnCount: number" : "count: number";
  return `export type Person = {
  id: string;
  name: string;
  email: string;
  role: string;
  team: string;
  location: string;
  status: string;
  score: number;
  salary: number;
  startDate: string;
  remote: boolean;
  phone: string;
  notes: string;
};

export const teams = ["Design systems", "Platform", "Data", "Product"];
export const locations = ["Hanoi", "Berlin", "Lagos", "Lisbon", "Osaka"];
export const statuses = ["active", "pending", "paused"];

const firstNames = ["Maya", "Jon", "Priya", "Luca", "Noor", "Sam", "Elena", "Theo", "Aiko", "Omar"];
const lastNames = ["Chen", "Bell", "Shah", "Rossi", "Haddad", "Okafor", "Voss", "Martin", "Sato"];
const roles = ["Designer", "Engineer", "Analyst", "Manager", "Support", "Writer", "Researcher"];
const notes = ["", "On leave until Monday", "", "Mentors two new hires", "Prefers async", ""];

const pick = (items: string[], index: number) => items[index % items.length]!;
const twoDigits = (value: number) => String(value).padStart(2, "0");

/** Made-up rows, the same on every load. Replace them with your own data. */
export function createPeople(${count}): Person[] {
  return Array.from({ length: count }, (_, index) => {
    const first = pick(firstNames, index);
    const last = pick(lastNames, index);
    const month = twoDigits(1 + ((index * 5) % 12));
    const day = twoDigits(1 + ((index * 11) % 28));
    return {
      id: \`p\${index + 1}\`,
      name: \`\${first} \${last}\`,
      email: \`\${first}.\${last}\${index + 1}@example.com\`.toLowerCase(),
      role: pick(roles, index),
      team: pick(teams, index),
      location: pick(locations, index),
      status: pick(statuses, index),
      score: 40 + ((index * 37) % 61),
      salary: 42_000 + ((index * 1_700) % 78_000),
      startDate: \`\${2016 + (index % 10)}-\${month}-\${day}\`,
      remote: index % 2 === 0,
      phone: \`555-01\${twoDigits(index % 100)}\`,
      notes: pick(notes, index),${extra ? "\n      ...extraValues(index, columnCount)," : ""}
    };
  });
}
${
  hasRows(settings, api)
    ? `
/** A new row, with an ID no other row has. */
export function createPerson(): Person {
  return {
    id: crypto.randomUUID(),
    name: "",
    email: "",
    role: "",
    team: "Platform",
    location: "Hanoi",
    status: "pending",
    score: 0,
    salary: 42_000,
    startDate: "2026-01-05",
    remote: false,
    phone: "",
    notes: "",${extra ? `\n    ...extraValues(0, ${settings.columns}),` : ""}
  };
}
`
    : ""
}${
    extra
      ? `
/** The values of the number columns: c13, c14 and on. */
function extraValues(row: number, columnCount: number): Record<string, number> {
  const values: Record<string, number> = {};
  for (let column = ${defaultSettings.columns + 1}; column <= columnCount; column++) {
    values[\`c\${column}\`] = row * 1000 + column;
  }
  return values;
}
`
      : ""
  }`;
}

/** The column features every column shares, or null when all are at their defaults. */
function sharedFeatures(settings: PlaygroundSettings, old: boolean): string | null {
  const fields: string[] = [];
  for (const [key] of columnFeatures) {
    // `editable` and `filterable` are off by default, the others are on.
    if (key === "editable" || key === "filterable") {
      if (settings[key]) fields.push(`${key}: true`);
    } else if (!settings[key] && !(old && key === "hideable")) {
      fields.push(`${key}: false`);
    }
  }
  if (fields.length === 0) return null;
  const oneLine = `const shared = { ${fields.join(", ")} };`;
  return oneLine.length <= 100
    ? oneLine
    : ["const shared = {", ...fields.map((field) => `  ${field},`), "};"].join("\n");
}

function columnsTsx(settings: PlaygroundSettings, api: Api): string {
  const old = api === 1;
  const now = api === 3;
  const { editable } = settings;
  const check = editable && settings.asyncEmail;
  const shared = sharedFeatures(settings, old);

  const column = (...fields: string[]) => {
    const all = [...(shared === null ? [] : ["...shared"]), ...fields];
    const oneLine = `  { ${all.join(", ")} },`;
    if (oneLine.length <= 100 && !oneLine.includes("\n")) return oneLine;
    return ["  {", ...all.map((field) => `    ${field},`), "  },"].join("\n");
  };
  const rule = (code: string) => (editable ? [`validate: ${code}`] : []);
  // 0.1 has no select editor, so its text is checked against the list.
  const choice = (options: string) =>
    old ? rule(`oneOf(${options})`) : editable ? ['editor: "select"', `options: ${options}`] : [];
  const number = editable ? ['editor: "number"'] : [];
  // The type also decides how a read-only cell looks.
  const type = (...fields: string[]) => (now ? fields : []);
  const total = now && settings.totals ? ['summary: "average"'] : [];

  const remote = old
    ? [
        // 0.1 has no checkbox editor, and its text editor would turn true into "true".
        ...(editable ? ["editable: false"] : []),
        'cell: ({ value }) => (value ? "Yes" : "No")',
      ]
    : ['editor: "checkbox"'];

  const columns = [
    column(
      'id: "name"',
      'header: "Name"',
      "width: 175",
      ...rule(
        '(value) =>\n      String(value).trim().length >= 2 ? null : "Name must be at least 2 characters"',
      ),
    ),
    column(
      'id: "email"',
      'header: "Email"',
      "width: 235",
      ...type('editor: "email"'),
      ...rule(
        '(value) => (/^\\S+@\\S+\\.\\S+$/.test(String(value)) ? null : "Enter an email address")',
      ),
      ...(check ? ["validateAsync: checkEmails"] : []),
    ),
    column('id: "role"', 'header: "Role"', "width: 140"),
    column('id: "team"', 'header: "Team"', "width: 160", ...choice("teams")),
    column(
      'id: "location"',
      'header: "Location"',
      "width: 155",
      ...choice("locations"),
      ...(editable ? type("searchable: true") : []),
    ),
    column('id: "status"', 'header: "Status"', "width: 165", ...choice("statuses")),
    column(
      'id: "score"',
      'header: "Score"',
      "width: 140",
      ...number,
      ...total,
      ...rule('between("Score", 0, 100)'),
    ),
    column(
      'id: "salary"',
      'header: "Salary"',
      "width: 145",
      ...number,
      ...rule('between("Salary", 0, 1_000_000)'),
      ...total,
      now
        ? 'format: { style: "currency", currency: "USD", decimals: 0 }'
        : 'cell: ({ value }) => `$${Number(value).toLocaleString("en-US")}`',
    ),
    column(
      'id: "startDate"',
      'header: "Start date"',
      "width: 165",
      ...type('editor: "date"'),
      ...rule('(value) => (isDate(value) ? null : "Enter a date as YYYY-MM-DD")'),
    ),
    ...(old && editable
      ? ["  // Gridly 0.1 has no checkbox editor, so Remote is read-only here."]
      : []),
    column('id: "remote"', 'header: "Remote"', "width: 140", ...remote),
    column('id: "phone"', 'header: "Phone"', "width: 140"),
    column('id: "notes"', 'header: "Notes"', "width: 220", ...type('editor: "longtext"')),
  ];

  const first = defaultSettings.columns + 1;
  const extra = settings.columns - defaultSettings.columns;
  if (extra > 0) {
    columns.push(
      [
        `  // Column ${first} and on: numbers.`,
        `  ...Array.from({ length: ${extra} }, (_, index): GridColumnDef<Person> => ({`,
        ...(shared === null ? [] : ["    ...shared,"]),
        `    id: \`c\${index + ${first}}\`,`,
        `    header: \`Column \${index + ${first}}\`,`,
        "    width: 110,",
        ...(editable
          ? [
              '    editor: "number",',
              '    validate: (value) => (Number.isFinite(value) ? null : "Enter a number"),',
            ]
          : []),
        "  })),",
      ].join("\n"),
    );
  }

  const lists = editable ? ["locations", "statuses", "teams"] : [];
  const blocks = [
    [
      `import type { ${check ? "GridAsyncValidate, " : ""}GridColumnDef } from "@niano/gridly";`,
      lists.length > 0
        ? `import { ${lists.join(", ")}, type Person } from "./data";`
        : 'import type { Person } from "./data";',
    ].join("\n"),
  ];
  if (editable) {
    blocks.push(`const between = (name: string, min: number, max: number) => (value: unknown) =>
  typeof value === "number" && value >= min && value <= max
    ? null
    : \`\${name} must be a number from \${min} to \${max}\`;`);
    if (old) {
      blocks.push(`const oneOf = (options: string[]) => (value: unknown) =>
  options.includes(String(value)) ? null : \`Choose \${options.join(", ")}\`;`);
    }
    blocks.push(`function isDate(value: unknown): boolean {
  if (typeof value !== "string" || !/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) return false;
  const date = new Date(\`\${value}T00:00:00Z\`);
  // Dates such as 2024-02-31 roll over to another day.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}`);
  }
  if (check) {
    blocks.push(
      [
        '// Call your API here. This stand-in refuses emails that contain "taken".',
        "const checkEmails: GridAsyncValidate<Person> = async (cells) => {",
        `  await new Promise((resolve) => setTimeout(resolve, ${settings.latency}));`,
        ...(settings.failRate > 0
          ? [
              `  if (Math.random() < ${settings.failRate / 100}) throw new Error("The check failed");`,
            ]
          : []),
        "  return cells.map((cell) =>",
        '    String(cell.value).toLowerCase().includes("taken") ? "This email is already in use" : null,',
        "  );",
        "};",
      ].join("\n"),
    );
  }
  if (shared !== null) blocks.push(`// What every column gets.\n${shared}`);
  blocks.push(`export const peopleColumns: GridColumnDef<Person>[] = [\n${columns.join("\n")}\n];`);
  return `${blocks.join("\n\n")}\n`;
}

/** The props of `<Grid>` that differ from its defaults. */
function gridProps(settings: PlaygroundSettings, api: Api): string[] {
  const props = ['defaultColumnPinning={{ left: ["name"], right: [] }}'];
  if (settings.rowHeight !== defaultSettings.rowHeight) {
    props.push(`rowHeight={${settings.rowHeight}}`);
  }
  if (settings.overscan !== defaultSettings.overscan) {
    props.push(`overscan={${settings.overscan}}`);
  }
  if (settings.theme === "custom") props.push('className="my-grid-theme"');
  if (api === 1) return props;
  if (settings.height !== defaultSettings.height) props.push(`height="${settings.height}"`);
  if (settings.columnVirtualization !== "auto") {
    props.push(`columnVirtualization={${settings.columnVirtualization === "on"}}`);
  }
  if (settings.columnOverscan !== defaultSettings.columnOverscan && columnsAreVirtual(settings)) {
    props.push(`columnOverscan={${settings.columnOverscan}}`);
  }
  if (api === 2) return props;
  props.push(settings.csv ? "toolbar={toolbar}" : "toolbar");
  if (!settings.find) props.push("find={false}");
  if (settings.selectRows) props.push("selectableRows");
  if (settings.pages) props.push("defaultPagination={{ pageIndex: 0, pageSize: 50 }}");
  return props;
}

/** The `<Grid>` element, on one line when it fits. */
function gridElement(props: string[]): string[] {
  const oneLine = `      <Grid<Person> ${props.join(" ")} />`;
  return oneLine.length <= 100
    ? [oneLine]
    : ["      <Grid<Person>", ...props.map((prop) => `        ${prop}`), "      />"];
}

/** Export and import, each a function of the component. `load` puts the rows in place. */
function csvFunctions(data: string, load: string, old: boolean): string[] {
  return [...exportFunction(data), ...importFunction(load, old)];
}

function exportFunction(data: string): string[] {
  return [
    "  const exportFile = () => {",
    `    const csv = new Blob([exportCsv(${data}, peopleColumns)], { type: "text/csv" });`,
    '    const link = document.createElement("a");',
    "    link.href = URL.createObjectURL(csv);",
    '    link.download = "people.csv";',
    "    link.click();",
    "    URL.revokeObjectURL(link.href);",
    "  };",
  ];
}

function importFunction(load: string, old: boolean): string[] {
  return [
    "  const importFile = async (file: File) => {",
    "    const { rows, errors } = importCsv(await file.text(), peopleColumns, { hasHeaderRow: true });",
    "    if (rows === null || errors.length > 0) {",
    '      setMessage(errors[0]?.message ?? "Nothing to import.");',
    "      return;",
    "    }",
    ...(old
      ? [
          "    // Gridly 0.1 gives every cell as text.",
          "    const typed = (key: string, text: string) =>",
          '      /^(score|salary|c\\d+)$/.test(key) ? Number(text) : key === "remote" ? text === "true" : text;',
          "    const people = rows.map((row, index) => ({",
          "      ...Object.fromEntries(Object.entries(row).map(([key, text]) => [key, typed(key, text)])),",
          "      id: `csv${index + 1}`,",
          "    }));",
          `    ${load}(people as Person[]);`,
        ]
      : [
          "    const people = rows.map((row, index) => ({ ...row, id: `csv${index + 1}` }));",
          `    ${load}(people as Person[]);`,
        ]),
    "    setMessage(`Imported ${rows.length} rows.`);",
    "  };",
  ];
}

const csvButtons = [
  "      <p>",
  '        <button onClick={exportFile}>Export CSV</button>{" "}',
  "        <label>",
  '          Import CSV{" "}',
  "          <input",
  '            type="file"',
  '            accept=".csv"',
  "            onChange={(event) => {",
  "              const file = event.target.files?.[0];",
  "              if (file) void importFile(file);",
  "            }}",
  "          />",
  "        </label>",
  "      </p>",
];

/**
 * From 0.3.0 the grid's toolbar has the buttons: undo, redo, add row, export, discard and
 * save. Older versions need them written in the app.
 */
function appTsx(settings: PlaygroundSettings, api: Api): string {
  const old = api === 1;
  const now = api === 3;
  const withRows = hasRows(settings, api);
  const { editable, csv } = settings;
  const imports = [
    ...(csv && !now ? ["exportCsv"] : []),
    "Grid",
    ...(editable ? ["GridErrorList"] : []),
    ...(csv ? ["importCsv"] : []),
    ...(csv && now ? ["type GridToolbarItem"] : []),
    ...(editable ? ["useGridForm"] : []),
  ];
  const hooks = now ? (csv ? ["useRef", "useState"] : []) : editable || csv ? ["useState"] : [];
  const create =
    settings.columns > defaultSettings.columns
      ? `createPeople(${settings.rows}, ${settings.columns})`
      : `createPeople(${settings.rows})`;

  const blocks = [
    [
      `import { ${imports.join(", ")} } from "@niano/gridly";`,
      'import "@niano/gridly-themes/styles.css";',
      ...(hooks.length > 0 ? [`import { ${hooks.join(", ")} } from "react";`] : []),
      'import { peopleColumns } from "./columns";',
      `import { createPeople, ${withRows ? "createPerson, " : ""}type Person } from "./data";`,
      ...(settings.theme === "custom" ? ['import "./styles.css";'] : []),
    ].join("\n"),
    [
      `const ${!editable && csv ? "firstPeople" : "people"} = ${create};`,
      "const getRowId = (row: Person) => row.id;",
    ].join("\n"),
  ];

  const main = `    <main style={{ margin: "2rem", fontFamily: "system-ui" }}>`;
  const props = gridProps(settings, api);
  const message = '  const [message, setMessage] = useState("");';
  // Import is a button of the app's own in the toolbar; it opens a hidden file input.
  const toolbar = [
    "  const fileInput = useRef<HTMLInputElement>(null);",
    "  const toolbar: GridToolbarItem[] = [",
    '    "default",',
    '    "|",',
    '    { id: "import", label: "Import CSV", onSelect: () => fileInput.current?.click() },',
    '    "exportCsv",',
    "  ];",
  ];
  const fileInput = [
    "      <input",
    "        ref={fileInput}",
    '        type="file"',
    '        accept=".csv"',
    "        hidden",
    "        onChange={(event) => {",
    "          const file = event.target.files?.[0];",
    "          if (file) void importFile(file);",
    '          event.target.value = "";',
    "        }}",
    "      />",
    '      <p role="status">{message}</p>',
  ];

  if (!editable) {
    blocks.push(
      [
        "export function App() {",
        ...(csv
          ? [
              "  const [people, setPeople] = useState(firstPeople);",
              message,
              "",
              ...(now
                ? [...importFunction("setPeople", old), ...toolbar]
                : csvFunctions("people", "setPeople", old)),
              "",
            ]
          : []),
        "  return (",
        main,
        "      <h1>Gridly example</h1>",
        "      <p>A read-only table. Sort a column, or select cells and copy them.</p>",
        ...(csv && !now ? csvButtons : []),
        ...gridElement([
          "data={people}",
          "columns={peopleColumns}",
          "getRowId={getRowId}",
          ...props,
        ]),
        ...(csv ? (now ? fileInput : ['      <p role="status">{message}</p>']) : []),
        "    </main>",
        "  );",
        "}",
      ].join("\n"),
    );
    return `${blocks.join("\n\n")}\n`;
  }

  const save = settings.submitFails
    ? [
        "    onSubmit: () => {",
        "      // Send the changed rows to your API here. This stand-in always fails.",
        '      throw new Error("The server is not reachable");',
        "    },",
      ]
    : settings.serverErrors
      ? [
          "    onSubmit: ({ changedRows }) => {",
          "      // Send changedRows to your API here. This stand-in refuses large salaries.",
          "      const errors = changedRows",
          "        .filter((row) => row.salary > 500_000)",
          "        .map((row) => ({",
          "          rowId: row.id,",
          '          columnId: "salary",',
          '          message: "Over the approved budget of $500,000",',
          "        }));",
          "      return { errors };",
          "    },",
        ]
      : [
          "    onSubmit: ({ changedRows }) => {",
          "      // Send changedRows to your API here.",
          '      console.log("Saving", changedRows);',
          "    },",
        ];

  const form = [
    "  const form = useGridForm<Person>({",
    "    initialData: people,",
    "    columns: peopleColumns,",
    "    getRowId,",
    ...(withRows ? ["    createRow: createPerson,", '    pasteOverflow: "addRows",'] : []),
    ...save,
    "  });",
  ];
  const hint = "Double-click a cell to edit it. Edits stay a draft until you save.";

  blocks.push(
    (now
      ? [
          "export function App() {",
          ...(csv ? [message] : []),
          ...form,
          ...(csv ? ["", ...importFunction("form.reset", old), ...toolbar] : []),
          "",
          "  return (",
          main,
          "      <h1>Gridly example</h1>",
          `      <p>${hint}</p>`,
          ...gridElement(["{...form.gridProps}", ...props]),
          ...(csv ? fileInput : []),
          "      <GridErrorList form={form} />",
          "    </main>",
          "  );",
          "}",
        ]
      : [
          "export function App() {",
          message,
          ...form,
          "",
          "  const save = async () => {",
          "    const { status } = await form.submit();",
          '    setMessage(status === "submitted" ? "Saved." : `Not saved: ${status}.`);',
          "  };",
          "  const discard = () => {",
          "    form.reset();",
          '    setMessage("");',
          "  };",
          ...(csv ? csvFunctions("form.data", "form.reset", old) : []),
          "",
          "  return (",
          main,
          "      <h1>Gridly example</h1>",
          `      <p>${hint}</p>`,
          ...(csv ? csvButtons : []),
          ...gridElement(["{...form.gridProps}", ...props]),
          "      <p>",
          "        <button onClick={save} disabled={form.isSubmitting || !form.isDirty}>",
          "          Save changes",
          '        </button>{" "}',
          "        <button onClick={discard} disabled={!form.isDirty}>",
          "          Discard",
          '        </button>{" "}',
          '        <span role="status">{message}</span>',
          "      </p>",
          "      <GridErrorList form={form} />",
          "    </main>",
          "  );",
          "}",
        ]
    ).join("\n"),
  );
  return `${blocks.join("\n\n")}\n`;
}

/** The files a reader copies into an app of their own. */
function sourceFiles(settings: PlaygroundSettings, api: Api): ProjectFiles {
  return {
    "src/App.tsx": appTsx(settings, api),
    "src/columns.tsx": columnsTsx(settings, api),
    "src/data.ts": dataTs(settings, api),
    ...(settings.theme === "custom" ? { "src/styles.css": stylesCss } : {}),
  };
}

/**
 * The code of the grid as it is set up now, by file name. Like the docs, it is for the
 * Gridly in this repository.
 */
export function setupCode(settings: PlaygroundSettings): ProjectFiles {
  return Object.fromEntries(
    Object.entries(sourceFiles(settings, 3)).map(([path, code]) => [
      path.replace("src/", ""),
      code,
    ]),
  );
}

/** The Vite project for the grid as it is set up now, for Gridly `version` from npm. */
export function stackblitzProject(settings: PlaygroundSettings, version: string): ProjectFiles {
  return {
    "package.json": packageJson(version),
    "index.html": indexHtml,
    "vite.config.ts": viteConfig,
    "tsconfig.json": tsconfig,
    "src/main.tsx": mainTsx,
    ...sourceFiles(settings, apiOf(version)),
  };
}
