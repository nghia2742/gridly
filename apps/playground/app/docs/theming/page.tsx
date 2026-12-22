import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";
import { DirectoryGridDemo } from "@/components/demos/directory-grid";

export const metadata: Metadata = {
  title: "Theming",
  description: "Optional Gridly stylesheet, semantic classes and CSS custom properties.",
};

const themeCssCode = `.my-grid {
  --gridly-color-bg: #f3fbf7;
  --gridly-color-text: #0f2a22;
  --gridly-color-header-bg: #0f2a22;
  --gridly-color-header-text: #f0fdf9;
  --gridly-color-selection-bg: #99f6e4;
  --gridly-color-active-ring: #0f766e;
  --gridly-spacing-cell-x: 1rem;
  --gridly-border-radius: 8px;
}`;

const themeUsageCode = `import "@niano/gridly-themes/styles.css";
import "./my-grid.css";
import { Grid, type GridColumnDef } from "@niano/gridly";

type Member = { id: string; name: string };

const columns: GridColumnDef<Member>[] = [
  { id: "name", accessorKey: "name", header: "Name" },
];

export function ThemedGrid({ rows }: { rows: Member[] }) {
  return (
    <Grid
      className="my-grid"
      data={rows}
      columns={columns}
      getRowId={(row) => row.id}
    />
  );
}`;

const shadcnCode = `import "./globals.css"; // your shadcn/ui tokens
import "@niano/gridly-themes/styles.css";
import "@niano/gridly-themes/shadcn.css";`;

const shadcnTokens = [
  ["--background, --foreground", "Cells and text"],
  ["--muted", "Header and row hover"],
  ["--muted-foreground", "Secondary text"],
  ["--border, --input", "Cell lines and control borders"],
  ["--primary", "Active cell, selection, fill and the Save button"],
  ["--popover", "Column menu, editors and other controls"],
  ["--destructive", "Errors and invalid cells"],
  ["--radius", "Corners"],
];

const colorModeToggleCode = `// Your own switch: put the choice on the root.
function applyTheme(choice: "light" | "dark" | "system") {
  const dark =
    choice === "dark" ||
    (choice === "system" &&
      matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.classList.toggle("light", !dark);
}`;

const customDarkCode = `/* Your own palette for both modes. A derived token is resolved
   where it is declared, so declare the tints again in the dark rule. */
.my-grid {
  --gridly-color-active-ring: #0f766e;
  --gridly-color-selection-bg: color-mix(
    in oklab, #0f766e 20%, var(--gridly-color-bg)
  );
}

.dark .my-grid {
  --gridly-color-bg: #0f1a19;
  --gridly-color-text: #d8e8e5;
  --gridly-color-active-ring: #5fd0c8;
  --gridly-color-selection-bg: color-mix(
    in oklab, #5fd0c8 28%, var(--gridly-color-bg)
  );
}`;

const tokens = [
  ["--gridly-color-bg", "Grid background"],
  ["--gridly-color-text", "Body text"],
  ["--gridly-color-header-bg", "Header background"],
  ["--gridly-color-selection-bg", "Selected cell background"],
  ["--gridly-color-active-bg", "Active cell background"],
  ["--gridly-color-active-ring", "Active cell focus ring"],
  ["--gridly-color-fill-handle", "Handle for drag to fill"],
  ["--gridly-color-pin-shadow", "Shadow at the edge of pinned columns"],
  ["--gridly-color-changed-marker", "Corner mark of a changed cell in a form"],
  ["--gridly-color-invalid-bg", "Background of an invalid cell in a form"],
  ["--gridly-spacing-cell-x", "Horizontal cell padding"],
  ["--gridly-border-radius", "Corner radius of the Grid root, inputs and header controls"],
];

export default function ThemingDocsPage() {
  return (
    <DocsPage
      title="Theming"
      lead="The stylesheet is optional and needs neither Tailwind nor shadcn/ui. Override its CSS custom properties from any CSS file."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Switch the custom theme on and off. Only the grid&apos;s class names and CSS properties
          change.
        </DemoCaption>
        <DirectoryGridDemo showThemeToggle />
      </DocsSection>

      <DocsSection title="Import and override">
        <p>
          Import <code>@niano/gridly-themes/styles.css</code> once. Its styles stay under Gridly
          class names.
        </p>
        <p>
          Set tokens on <code>:root</code>, any wrapper, or a class you pass as{" "}
          <code>className</code>. The defaults have zero specificity, so you do not need{" "}
          <code>!important</code>.
        </p>
        <CodeBlock title="my-grid.css" code={themeCssCode} />
        <CodeBlock title="themed-grid.tsx" code={themeUsageCode} />
        <p>
          You can also style classes such as <code>gridly-cell-selected</code>. All are listed under{" "}
          <Link href="/docs/api#styling">styling in the API reference</Link>.
        </p>
      </DocsSection>

      <DocsSection title="Light and dark mode">
        <p>
          The same stylesheet has a light and a dark palette. You can set the mode for the whole
          page or for one grid.
        </p>
        <DocsTable
          head={["You want", "What to set"]}
          rows={[
            [
              "Follow the system",
              <>
                Nothing. The grid follows <code>prefers-color-scheme</code>.
              </>,
            ],
            [
              "Force dark",
              <>
                <code>class=&quot;dark&quot;</code> or{" "}
                <code>data-gridly-theme=&quot;dark&quot;</code> on the root or a wrapper.
              </>,
            ],
            [
              "Force light",
              <>
                <code>class=&quot;light&quot;</code> or{" "}
                <code>data-gridly-theme=&quot;light&quot;</code> on the root or a wrapper.
              </>,
            ],
          ]}
        />
        <DemoCaption>
          Choose a palette for this grid only. &quot;Follow page&quot; uses the mode from the header
          toggle.
        </DemoCaption>
        <DirectoryGridDemo showModeToggle />
        <p>For your own switch, put the choice on the root:</p>
        <CodeBlock title="theme-switch.ts" code={colorModeToggleCode} />
        <p>
          Your own colors must cover both modes: override the tokens for light, and again under
          your dark selector.
        </p>
        <CodeBlock title="my-grid.css" code={customDarkCode} />
      </DocsSection>

      <DocsSection title="Use with shadcn/ui" id="shadcn-ui">
        <p>
          Add one more stylesheet and the grid takes your app&apos;s colors and corners, also when
          they change. Other apps do not need it.
        </p>
        <CodeBlock title="layout.tsx" code={shadcnCode} />
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Your token</th>
                <th>Where the grid uses it</th>
              </tr>
            </thead>
            <tbody>
              {shadcnTokens.map(([names, use]) => (
                <tr key={names}>
                  <td>
                    <code>{names}</code>
                  </td>
                  <td>{use}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul>
          <li>
            Dark mode follows the <code>dark</code> class of your app, not the system.
          </li>
          <li>
            The variables must hold complete colors, as with Tailwind CSS v4. Older templates store
            bare HSL channels; there, set tokens yourself, such as{" "}
            <code>--gridly-color-bg: hsl(var(--background))</code>.
          </li>
          <li>
            You can still override any <code>--gridly-*</code> token. If your dark mode has a dark
            primary color, set a lighter <code>--gridly-color-active-ring</code>.
          </li>
        </ul>
      </DocsSection>

      <DocsSection title="Selected tokens">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Token</th>
                <th>Purpose</th>
              </tr>
            </thead>
            <tbody>
              {tokens.map(([token, purpose]) => (
                <tr key={token}>
                  <td>
                    <code>{token}</code>
                  </td>
                  <td>{purpose}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Rows are measured, so changing spacing tokens is safe. The grid&apos;s height is the{" "}
          <Link href="/docs/sizing#height">
            <code>height</code> prop
          </Link>
          , not a token.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
