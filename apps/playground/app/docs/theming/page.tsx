import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection } from "@/components/docs/docs-page";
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

const columns: GridColumnDef<Member>[] = [{ id: "name", accessorKey: "name", header: "Name" }];

export function ThemedGrid({ rows }: { rows: Member[] }) {
  return (
    <Grid className="my-grid" data={rows} columns={columns} getRowId={(row) => row.id} />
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

const colorModeCode = `<!-- Follows the system: nothing to set. -->

<!-- Force a palette for the whole page. -->
<html class="dark">          <!-- or data-gridly-theme="dark" -->
<html class="light">         <!-- keeps light when the system is dark -->

<!-- Or for one grid, whatever the page is. -->
<div data-gridly-theme="dark">
  <Grid data={rows} columns={columns} getRowId={getRowId} />
</div>`;

const colorModeToggleCode = `// Your own switch: put the choice on the root.
function applyTheme(choice: "light" | "dark" | "system") {
  const dark =
    choice === "dark" ||
    (choice === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.classList.toggle("light", !dark);
}`;

const customDarkCode = `/* Your own palette for both modes. A derived token is resolved
   where it is declared, so declare the tints again in the dark rule. */
.my-grid {
  --gridly-color-active-ring: #0f766e;
  --gridly-color-selection-bg: color-mix(in oklab, #0f766e 20%, var(--gridly-color-bg));
}

.dark .my-grid {
  --gridly-color-bg: #0f1a19;
  --gridly-color-text: #d8e8e5;
  --gridly-color-active-ring: #5fd0c8;
  --gridly-color-selection-bg: color-mix(in oklab, #5fd0c8 28%, var(--gridly-color-bg));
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
      lead="Gridly never requires Tailwind or shadcn/ui. Its stylesheet is optional, isolated under Gridly class names, and driven by CSS custom properties you can override from any CSS file."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Toggle the custom theme class on the live grid below. Only semantic Gridly class names and
          CSS custom properties change; the card, buttons and badges are playground UI.
        </DemoCaption>
        <DirectoryGridDemo showThemeToggle />
      </DocsSection>

      <DocsSection title="Import and override">
        <p>
          Import <code>@niano/gridly-themes/styles.css</code> once in your app, then pass a consumer class
          through <code>className</code> or define tokens on <code>:root</code>, any ancestor
          wrapper or a class applied to the Grid root. Defaults are declared with zero specificity
          so your overrides do not need <code>!important</code>.
        </p>
        <CodeBlock title="my-grid.css" code={themeCssCode} />
        <CodeBlock title="themed-grid.tsx" code={themeUsageCode} />
        <p>
          Grid markup exposes semantic classes such as <code>gridly-grid</code>,{" "}
          <code>gridly-table</code>, <code>gridly-header-cell</code>, <code>gridly-cell</code>,{" "}
          <code>gridly-cell-active</code>, <code>gridly-cell-selected</code>,{" "}
          <code>gridly-cell-editing</code> and <code>gridly-editor-error</code>. The full reference
          lives in the <Link href="/docs/api#styling">API reference styling section</Link>.
        </p>
        <p>
          The stylesheet also ships a dark palette, described in{" "}
          <a href="#light-and-dark-mode">Light and dark mode</a> below. It follows <code>prefers-color-scheme</code>.
          Put <code>class=&quot;dark&quot;</code> or <code>data-gridly-theme=&quot;dark&quot;</code>{" "}
          on the root, or on any wrapper, to force it, and <code>class=&quot;light&quot;</code> or{" "}
          <code>data-gridly-theme=&quot;light&quot;</code> on the root to keep the light palette
          when the system is dark. The toggle in the header of this site sets that class.
        </p>
      </DocsSection>

      <DocsSection title="Light and dark mode">
        <p>
          Gridly ships a light and a dark palette in the same stylesheet. Without any setup the grid
          follows <code>prefers-color-scheme</code>. You can also decide the mode yourself, for the
          whole page or for a single grid.
        </p>
        <DemoCaption>
          Choose a palette for this grid only. &quot;Follow page&quot; uses the mode of the page,
          which the toggle in the header controls.
        </DemoCaption>
        <DirectoryGridDemo showModeToggle />
        <CodeBlock title="mode.html" code={colorModeCode} />
        <CodeBlock title="theme-switch.ts" code={colorModeToggleCode} />
        <p>
          To use your own colors in both modes, override the tokens for light and again under your
          dark selector, as the playground themes do.
        </p>
        <CodeBlock title="my-grid.css" code={customDarkCode} />
      </DocsSection>

      <DocsSection title="Use with shadcn/ui" id="shadcn-ui">
        <p>
          If your app uses shadcn/ui, add one more stylesheet and the grid takes your app&apos;s
          colors and corners, also when you change them later. It only reads your CSS variables:
          Gridly depends on neither shadcn/ui nor Tailwind, and other apps do not need this file.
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
            The variables must hold complete colors, as in shadcn/ui for Tailwind CSS v4. Older
            templates store bare HSL channels; there, set the <code>--gridly-*</code> tokens yourself,
            for example <code>--gridly-color-bg: hsl(var(--background))</code>.
          </li>
          <li>
            You can still override any <code>--gridly-*</code> token. If your primary color is dark
            in dark mode, set a lighter <code>--gridly-color-active-ring</code>.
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
          The Grid height is an inline style on the scroll container (400px, or the <code>height</code> prop); the header stays visible
          while it scrolls. Rendered rows are measured, so changing <code>--gridly-spacing-*</code>{" "}
          tokens is safe; a <code>rowHeight</code> close to the real height keeps the scrollbar
          steadier.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
