import { columnFeatures, defaultSettings, type PlaygroundSettings } from "./settings";

/** A runnable project: file paths and their text. */
export type ProjectFiles = Record<string, string>;

/**
 * The one switch between published APIs. The project installs Gridly from npm,
 * and 0.1.x has no `height`, `hideable`, `select` or `checkbox` editors and no
 * column virtualization. `version` is this repository's, raised at release.
 */
function isGridly01(version: string): boolean {
  return version.startsWith("0.1.");
}

/** A short note on what the reader changed that the published version cannot show. */
export function stackblitzNote(settings: PlaygroundSettings, version: string): string | null {
  if (!isGridly01(version)) return null;
  const lost = [
    ...(settings.height !== defaultSettings.height ? ["height"] : []),
    ...(settings.columnVirtualization === "on" ||
    // On "auto" a newer grid turns it on from 30 columns.
    (settings.columnVirtualization === "auto" && settings.columns >= 30)
      ? ["virtual columns"]
      : []),
  ];
  if (lost.length === 0) return null;
  const text = `${lost.join(" and ")} ${lost.join() === "height" ? "needs" : "need"} Gridly 0.2.0.`;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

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

function mainTsx(customTheme: boolean): string {
  return `import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@niano/gridly-themes/styles.css";
${customTheme ? 'import "./styles.css";\n' : ""}import { App } from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
`;
}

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

function dataTs(): string {
  return `export type Person = {
  id: string;
  name: string;
  email: string;
  role: string;
  team: string;
  score: number;
  salary: number;
  remote: boolean;
};

export const teams = ["Design systems", "Platform", "Data", "Product"];

const firstNames = ["Maya", "Jon", "Priya", "Luca", "Noor", "Sam", "Elena", "Theo", "Aiko", "Omar"];
const lastNames = ["Chen", "Bell", "Shah", "Rossi", "Haddad", "Okafor", "Voss", "Martin", "Sato"];
const roles = ["Designer", "Engineer", "Analyst", "Manager", "Support", "Writer", "Researcher"];

const pick = (items: string[], index: number) => items[index % items.length]!;

/** A validation message for numbers outside the range, or null. */
export const between = (value: unknown, min: number, max: number) =>
  Number(value) >= min && Number(value) <= max ? null : \`Use a number from \${min} to \${max}\`;

/** Made-up rows, the same on every load. Replace them with your own data. */
export function createPeople(count: number): Person[] {
  return Array.from({ length: count }, (_, index) => {
    const first = pick(firstNames, index);
    const last = pick(lastNames, index);
    return {
      id: \`p\${index + 1}\`,
      name: \`\${first} \${last}\`,
      email: \`\${first}.\${last}\${index + 1}@example.com\`.toLowerCase(),
      role: pick(roles, index),
      team: pick(teams, index),
      score: 40 + ((index * 37) % 61),
      salary: 42_000 + ((index * 1_700) % 78_000),
      remote: index % 2 === 0,
    };
  });
}
`;
}

/** The columns of the project's own table, before any number columns. */
const PROJECT_COLUMNS = 7;

/** How many number columns the chosen column count adds to the project's table. */
const extraColumns = (settings: PlaygroundSettings) =>
  settings.columns > defaultSettings.columns ? settings.columns - PROJECT_COLUMNS : 0;

/** The column features as one object that every column spreads. */
function sharedFeatures(settings: PlaygroundSettings, old: boolean): string {
  // Narrow enough for most of the columns to show at once.
  const fields = ["width: 130"];
  for (const [key] of columnFeatures) {
    // `editable` and `filterable` are off by default, the others are on.
    if (key === "editable" || key === "filterable") {
      if (settings[key]) fields.push(`${key}: true`);
    } else if (!settings[key] && !(old && key === "hideable")) {
      fields.push(`${key}: false`);
    }
  }
  return `{ ${fields.join(", ")} }`;
}

function column(fields: string[]): string {
  const oneLine = `  { ...shared, ${fields.join(", ")} },`;
  if (oneLine.length <= 100) return oneLine;
  return ["  {", "    ...shared,", ...fields.map((field) => `    ${field},`), "  },"].join("\n");
}

function columnsCode(settings: PlaygroundSettings, old: boolean): string {
  const { editable } = settings;
  const rules = (rule: string) => (editable ? [rule] : []);
  const remote = old
    ? [
        // 0.1 has no checkbox editor, and its text editor would turn true into "true".
        ...(editable ? ["editable: false"] : []),
        'cell: ({ value }) => (value ? "Yes" : "No")',
      ]
    : ['editor: "checkbox"'];
  const columns = [
    column([
      'id: "name"',
      'header: "Name"',
      ...rules(
        'validate: (value) => (String(value).trim().length < 2 ? "Name is too short" : null)',
      ),
    ]),
    column([
      'id: "email"',
      'header: "Email"',
      "width: 230",
      ...rules(
        'validate: (value) => (/^\\S+@\\S+\\.\\S+$/.test(String(value)) ? null : "Enter an email")',
      ),
      ...(editable && settings.asyncEmail ? ["validateAsync: checkEmails"] : []),
    ]),
    column(['id: "role"', 'header: "Role"']),
    column([
      'id: "team"',
      'header: "Team"',
      ...(old ? [] : ['editor: "select"', "options: teams"]),
      ...(old
        ? rules('validate: (value) => (teams.includes(String(value)) ? null : "Unknown team")')
        : []),
    ]),
    column([
      'id: "score"',
      'header: "Score"',
      'editor: "number"',
      ...rules("validate: (value) => between(value, 0, 100)"),
    ]),
    column([
      'id: "salary"',
      'header: "Salary"',
      'editor: "number"',
      ...rules("validate: (value) => between(value, 0, 1_000_000)"),
      'cell: ({ value }) => `$${Number(value).toLocaleString("en-US")}`',
    ]),
    ...(old && editable
      ? ["  // Gridly 0.1 has no checkbox editor, so Remote is read-only here."]
      : []),
    column(['id: "remote"', 'header: "Remote"', ...remote]),
    ...(extraColumns(settings) > 0
      ? [
          [
            "  ...extraNumbers.map((column) => ({",
            "    ...shared,",
            "    id: `c${column}`,",
            "    header: `Column ${column}`,",
            '    editor: "number" as const,',
            "  })),",
          ].join("\n"),
        ]
      : []),
  ];
  return `const columns: GridColumnDef<Person>[] = [\n${columns.join("\n")}\n];`;
}

/** The props of `<Grid>` that differ from its defaults. */
function gridProps(settings: PlaygroundSettings, old: boolean): string[] {
  const props = ['defaultColumnPinning={{ left: ["name"], right: [] }}'];
  if (settings.rowHeight !== defaultSettings.rowHeight) {
    props.push(`rowHeight={${settings.rowHeight}}`);
  }
  if (settings.overscan !== defaultSettings.overscan) {
    props.push(`overscan={${settings.overscan}}`);
  }
  if (settings.theme === "custom") props.push('className="my-grid-theme"');
  if (old) return props;
  if (settings.height !== defaultSettings.height) props.push(`height="${settings.height}"`);
  if (settings.columnVirtualization !== "auto") {
    props.push(`columnVirtualization={${settings.columnVirtualization === "on"}}`);
  }
  if (settings.columnOverscan !== defaultSettings.columnOverscan) {
    props.push(`columnOverscan={${settings.columnOverscan}}`);
  }
  return props;
}

function appTsx(settings: PlaygroundSettings, old: boolean): string {
  const { editable } = settings;
  const check = editable && settings.asyncEmail;
  const imports = editable
    ? [
        "Grid",
        "GridErrorList",
        "useGridForm",
        ...(check ? ["type GridAsyncValidate"] : []),
        "type GridColumnDef",
      ]
    : ["Grid", "type GridColumnDef"];
  const usesTeams = !old || editable;

  const blocks = [
    [
      `import { ${imports.join(", ")} } from "@niano/gridly";`,
      ...(editable ? ['import { useState } from "react";'] : []),
      `import { ${editable ? "between, " : ""}createPeople, ${usesTeams ? "teams, " : ""}type Person } from "./data";`,
    ].join("\n"),
    [
      ...(extraColumns(settings) > 0
        ? [
            "// Number columns after the named ones, with a value in every row.",
            `const extraNumbers = Array.from({ length: ${extraColumns(settings)} }, (_, index) => index + ${PROJECT_COLUMNS + 1});`,
            `const people = createPeople(${settings.rows}).map((person, row) => ({`,
            "  ...person,",
            "  ...Object.fromEntries(extraNumbers.map((column) => [`c${column}`, row * 1000 + column])),",
            "}));",
          ]
        : [`const people = createPeople(${settings.rows});`]),
      "const getRowId = (row: Person) => row.id;",
    ].join("\n"),
  ];

  if (check) {
    blocks.push(`// Call your API here. This stand-in refuses emails that contain "taken".
const checkEmails: GridAsyncValidate<Person> = async (cells) => {
  await new Promise((resolve) => setTimeout(resolve, ${settings.latency}));
  return cells.map((cell) => (String(cell.value).includes("taken") ? "Already in use" : null));
};`);
  }

  blocks.push(
    `// What every column gets.\nconst shared = ${sharedFeatures(settings, old)};`,
    columnsCode(settings, old),
  );

  const main = `    <main style={{ margin: "2rem", fontFamily: "system-ui" }}>`;
  const props = gridProps(settings, old).map((prop) => `        ${prop}`);

  if (!editable) {
    blocks.push(
      [
        "export function App() {",
        "  return (",
        main,
        "      <h1>Gridly example</h1>",
        "      <p>A read-only table. Sort a column, or select cells and copy them.</p>",
        "      <Grid<Person>",
        "        data={people}",
        "        columns={columns}",
        "        getRowId={getRowId}",
        ...props,
        "      />",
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
          '        .map((row) => ({ rowId: row.id, columnId: "salary", message: "Over budget" }));',
          "      return { errors };",
          "    },",
        ]
      : [
          "    onSubmit: ({ changedRows }) => {",
          "      // Send changedRows to your API here.",
          '      console.log("Saving", changedRows);',
          "    },",
        ];

  blocks.push(
    [
      "export function App() {",
      '  const [message, setMessage] = useState("");',
      "  const form = useGridForm<Person>({",
      "    initialData: people,",
      "    columns,",
      "    getRowId,",
      ...save,
      "  });",
      "",
      "  const save = async () => {",
      "    const { status } = await form.submit();",
      '    setMessage(status === "submitted" ? "Saved." : `Not saved: ${status}.`);',
      "  };",
      "  const discard = () => {",
      "    form.reset();",
      '    setMessage("");',
      "  };",
      "",
      "  return (",
      main,
      "      <h1>Gridly example</h1>",
      "      <p>Double-click a cell to edit it. Edits stay a draft until you save.</p>",
      "      <Grid<Person>",
      "        {...form.gridProps}",
      ...props,
      "      />",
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
    ].join("\n"),
  );
  return `${blocks.join("\n\n")}\n`;
}

/** The Vite project for the grid as it is set up now, for Gridly `version` from npm. */
export function stackblitzProject(settings: PlaygroundSettings, version: string): ProjectFiles {
  const old = isGridly01(version);
  const customTheme = settings.theme === "custom";
  return {
    "package.json": packageJson(version),
    "index.html": indexHtml,
    "vite.config.ts": viteConfig,
    "tsconfig.json": tsconfig,
    "src/main.tsx": mainTsx(customTheme),
    "src/App.tsx": appTsx(settings, old),
    "src/data.ts": dataTs(),
    ...(customTheme ? { "src/styles.css": stylesCss } : {}),
  };
}
