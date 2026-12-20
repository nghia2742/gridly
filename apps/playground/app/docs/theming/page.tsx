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

const themeUsageCode = `import "@gridly/themes/styles.css";
import "./my-grid.css";
import { Grid, type GridColumnDef } from "@gridly/react";

type Member = { id: string; name: string };

const columns: GridColumnDef<Member>[] = [{ id: "name", accessorKey: "name", header: "Name" }];

export function ThemedGrid({ rows }: { rows: Member[] }) {
  return (
    <Grid className="my-grid" data={rows} columns={columns} getRowId={(row) => row.id} />
  );
}`;

const tokens = [
  ["--gridly-color-bg", "Grid background"],
  ["--gridly-color-text", "Body text"],
  ["--gridly-color-header-bg", "Header background"],
  ["--gridly-color-selection-bg", "Selected cell background"],
  ["--gridly-color-active-bg", "Active cell background"],
  ["--gridly-color-active-ring", "Active cell focus ring"],
  ["--gridly-spacing-cell-x", "Horizontal cell padding"],
  ["--gridly-border-radius", "Corner radius of the Grid root, inputs and header controls"],
];

export default function ThemingDocsPage() {
  return (
    <DocsPage
      title="Theming"
      lead="Gridly never requires Tailwind or shadcn/ui. Its stylesheet is optional, isolated under Gridly class names, and driven by CSS custom properties you can override from any CSS file."
    >
      <DocsSection title="Import and override">
        <p>
          Import <code>@gridly/themes/styles.css</code> once in your app, then pass a consumer
          class through <code>className</code> or define tokens on <code>:root</code>, any ancestor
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
          The Grid height is driven by an inline 400px scroll container; the
          header stays visible while it scrolls. Rendered rows are measured, so changing{" "}
          <code>--gridly-spacing-*</code> tokens is safe; a <code>rowHeight</code> close to the real
          height keeps the scrollbar steadier.
        </p>
      </DocsSection>

      <DocsSection title="Working example">
        <DemoCaption>
          Toggle the custom theme class on the live grid below. Only semantic Gridly class names
          and CSS custom properties change; the card, buttons and badges are playground UI.
        </DemoCaption>
        <DirectoryGridDemo showThemeToggle />
      </DocsSection>

      <DocsSection title="Related guides">
        <p>
          The playground uses shadcn/ui and Tailwind only for its own shell; those dependencies
          never enter the published Gridly packages. See{" "}
          <Link href="/docs/custom-cells">Custom cells &amp; editors</Link> for renderer examples.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
