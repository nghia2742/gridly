import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";
import { CodeBlock } from "@/components/docs/code-block";
import { Details } from "@/components/docs/details";
import { DemoCaption, DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";
import { PictureList } from "@/components/docs/picture-list";
import { ThemeGrid } from "@/components/docs/theme-drawing";
import { DirectoryGridDemo } from "@/components/demos/directory-grid";

export const metadata: Metadata = {
  title: "Theming",
  description: "Optional Gridly stylesheet, semantic classes and CSS custom properties.",
};

const themeCssCode = `.my-grid {
  --gridly-color-bg: #f3fbf7;
  --gridly-color-text: #0f2a22;
  --gridly-color-header-bg: #ccfbf1;
  --gridly-color-header-text: #0f2a22;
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

/** The override of `themeCssCode`, for the drawing of it. */
const customTokens = {
  "--gridly-color-bg": "#f3fbf7",
  "--gridly-color-text": "#0f2a22",
  "--gridly-color-header-bg": "#ccfbf1",
  "--gridly-color-header-text": "#0f2a22",
  "--gridly-color-selection-bg": "#99f6e4",
  "--gridly-color-active-ring": "#0f766e",
  "--gridly-color-fill-handle": "#0f766e",
  "--gridly-color-active-bg": "color-mix(in oklab, #0f766e 6%, #f3fbf7)",
  "--gridly-border-radius": "8px",
} as CSSProperties;

const themePictures = [
  {
    title: "Default, light",
    caption: "Import the stylesheet once.",
    art: <ThemeGrid theme="light" />,
  },
  {
    title: "Your tokens",
    caption: "The override below. No !important needed.",
    art: <ThemeGrid theme="light" style={customTokens} />,
  },
  {
    title: "Dark",
    caption: "Built in. It follows the system.",
    art: <ThemeGrid theme="dark" />,
  },
];

const tokenPicture = [
  {
    title: "Token map",
    caption: "The numbers match the list below.",
    wide: true,
    art: <ThemeGrid theme="light" numbers />,
  },
];

export default function ThemingDocsPage() {
  return (
    <DocsPage
      title="Theming"
      lead="The stylesheet is optional and needs neither Tailwind nor shadcn/ui. Override its CSS variables."
    >
      <p>
        <Link href="/themes">Theme builder</Link>: pick a look on a real grid and copy the CSS.
      </p>

      <DocsSection title="Try it">
        <DemoCaption>Switch the theme. Only class names and CSS properties change.</DemoCaption>
        <DirectoryGridDemo showThemeToggle />
      </DocsSection>

      <DocsSection title="Import and override">
        <PictureList items={themePictures} />
        <p>
          Import <code>@niano/gridly-themes/styles.css</code>. Set tokens on <code>:root</code>, a
          wrapper or your <code>className</code>. Styles stay under Gridly class names.
        </p>
        <CodeBlock title="my-grid.css" code={themeCssCode} />
        <CodeBlock title="themed-grid.tsx" code={themeUsageCode} />
        <p>
          You can also style classes such as <code>gridly-cell-selected</code>:{" "}
          <Link href="/docs/api#styling">all classes</Link>.
        </p>
      </DocsSection>

      <DocsSection title="Light and dark mode">
        <p>Set the mode for the whole page or for one grid.</p>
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
          Choose a palette for this grid only. &quot;Follow page&quot; uses the header toggle.
        </DemoCaption>
        <DirectoryGridDemo showModeToggle />
        <p>For your own switch, put the choice on the root:</p>
        <CodeBlock title="theme-switch.ts" code={colorModeToggleCode} />
        <p>
          <strong>Your own colors must cover both modes:</strong> override the tokens for light, and
          again under your dark selector.
        </p>
        <CodeBlock title="my-grid.css" code={customDarkCode} />
      </DocsSection>

      <DocsSection title="Use with shadcn/ui" id="shadcn-ui">
        <p>One more stylesheet, and the grid takes your app&apos;s colors and corners.</p>
        <CodeBlock title="layout.tsx" code={shadcnCode} />
        <ul>
          <li>
            Dark mode follows your app&apos;s <code>dark</code> class, not the system.
          </li>
          <li>
            Variables must hold complete colors, as in Tailwind CSS v4. For bare HSL channels, set
            tokens yourself, such as <code>--gridly-color-bg: hsl(var(--background))</code>.
          </li>
          <li>
            Any <code>--gridly-*</code> token can still be overridden. With a dark primary color in
            dark mode, set a lighter <code>--gridly-color-active-ring</code>.
          </li>
        </ul>
        <Details summary="Which of your tokens it uses">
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
        </Details>
      </DocsSection>

      <DocsSection title="Selected tokens">
        <PictureList items={tokenPicture} />
        <ol className="max-w-none! pl-7! text-base!">
          {tokens.map(([name, purpose]) => (
            <li key={name}>
              <code>{name}</code> {purpose}
            </li>
          ))}
        </ol>
        <p>
          Rows are measured, so spacing tokens are safe to change. Grid height is the{" "}
          <Link href="/docs/sizing#height">
            <code>height</code> prop
          </Link>
          , not a token.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
