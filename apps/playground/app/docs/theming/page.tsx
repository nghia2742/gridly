import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoTabs } from "@/components/docs/demo-tabs";
import { DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";
import { Details } from "@/components/docs/details";
import { GoodToKnow, HowToUse, Options, TopDemo } from "@/components/docs/frame";
import { PictureList } from "@/components/docs/picture-list";
import { ThemeGrid } from "@/components/docs/theme-drawing";
import { DirectoryGridDemo } from "@/components/demos/directory-grid";
import { colorModeGridCode, themeCssCode, themedGridCode } from "@/components/demos/demo-code";
import { contrastChecks, presets, themeCss } from "@/components/themes/theme";

export const metadata: Metadata = {
  title: "Theming",
  description:
    "Optional Gridly stylesheet, semantic classes and CSS custom properties.",
};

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
  ["--gridly-tag-tint", "Tag of an option without a color of its own"],
  ["--gridly-rating-fill", "Filled icons of a rating"],
  ["--gridly-spacing-cell-x", "Horizontal cell padding"],
  ["--gridly-border-radius", "Corner radius of the Grid root, inputs and header controls"],
];

// The example and its ratios both come from the preset of the Theme builder, so they agree.
const highContrast = presets.find((preset) => preset.name === "High contrast")!.theme;
const highContrastCode = themeCss(highContrast, { scope: "one", dark: "class" });
const checks = contrastChecks(highContrast);
const ratioRows = checks
  .filter((check) => check.mode === "light")
  .map((light) => {
    const dark = checks.find((check) => check.mode === "dark" && check.label === light.label)!;
    return [
      light.label,
      `${light.ratio.toFixed(1)}:1 light, ${dark.ratio.toFixed(1)}:1 dark (needs ${light.needed}:1)`,
    ] as const;
  });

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
      lead={
        <>
          Pick a look in the <Link href="/themes">Theme builder</Link>, or set a few CSS variables.
        </>
      }
    >
      <TopDemo hint="Switch the theme, or make this grid light or dark. Only class names and CSS properties change.">
        <DemoTabs
          label="Custom theme"
          files={[
            { title: "themed-grid.tsx", code: themedGridCode },
            { title: "my-grid.css", code: themeCssCode },
            { title: "mode-grid.tsx", code: colorModeGridCode },
          ]}
        >
          <DirectoryGridDemo showThemeToggle showModeToggle />
        </DemoTabs>
      </TopDemo>

      <HowToUse
        steps={[
          {
            text: (
              <>
                Import <code>@niano/gridly-themes/styles.css</code> once.
              </>
            ),
          },
          {
            text: (
              <>
                Override <code>--gridly-*</code> tokens on <code>:root</code>, a wrapper or your{" "}
                <code>className</code>.
              </>
            ),
          },
        ]}
      />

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
        <p>Your own switch puts the choice on the root:</p>
        <CodeBlock title="theme-switch.ts" code={colorModeToggleCode} />
        <p>
          <strong>Your own colors must cover both modes:</strong> override the tokens for light, and
          again under your dark selector.
        </p>
        <CodeBlock title="my-grid.css" code={customDarkCode} />
      </DocsSection>

      <DocsSection title="High contrast">
        <p>
          A complete example with the existing tokens, plus an outline for the filter and Find fields. Put <code>my-grid</code> in the
          grid&apos;s <code>className</code>. The same colors are the High contrast preset of the{" "}
          <Link href="/themes">Theme builder</Link>.
        </p>
        <Details summary="The CSS">
          <CodeBlock title="high-contrast.css" code={highContrastCode} />
        </Details>
        <DocsTable head={["Pair", "Contrast, and what WCAG AA needs"]} rows={ratioRows} />
      </DocsSection>

      <DocsSection title="Use with shadcn/ui" id="shadcn-ui">
        <p>One more stylesheet, and the grid takes your app&apos;s colors and corners.</p>
        <CodeBlock title="layout.tsx" code={shadcnCode} />
      </DocsSection>

      <DocsSection title="Selected tokens" anchors={["import-and-override"]}>
        <p>
          Styles stay under Gridly class names, such as <code>gridly-cell-selected</code>. See{" "}
          <Link href="/docs/api#styling">all classes</Link>.
        </p>
        <PictureList items={tokenPicture} />
        <ol className="max-w-none! pl-7! text-base!">
          {tokens.map(([name, purpose]) => (
            <li key={name}>
              <code>{name}</code> {purpose}
            </li>
          ))}
        </ol>
      </DocsSection>

      <Options
        head="What you set"
        rows={[
          ["className", "Your class on the grid root, to scope tokens.", "None"],
          [<code key="n">--gridly-*</code>, "Colors, spacing and corners.", "Built-in palette"],
          [<code key="n">data-gridly-theme</code>, '"light" or "dark" on the root or a wrapper.', "Follows the system"],
        ]}
      />

      <GoodToKnow
        items={[
          {
            question: "Which of my shadcn tokens does the grid use?",
            answer: (
              <DocsTable
                head={["Your token", "Where the grid uses it"]}
                rows={shadcnTokens.map(([names, use]) => [<code key={names}>{names}</code>, use])}
              />
            ),
          },
          {
            question: "What differs with shadcn.css?",
            answer: (
              <ul className="list-disc pl-5">
                <li>
                  Dark mode follows your app&apos;s <code>dark</code> class, not the system.
                </li>
                <li>
                  Variables must hold complete colors, as in Tailwind CSS v4. For bare HSL channels,
                  set tokens yourself, such as <code>--gridly-color-bg: hsl(var(--background))</code>.
                </li>
                <li>
                  Any token can still be overridden. With a dark primary color in dark mode, set a
                  lighter <code>--gridly-color-active-ring</code>.
                </li>
              </ul>
            ),
          },
          {
            question: "Can I change the spacing safely?",
            answer: (
              <>
                Yes, rows are measured. Grid height is the{" "}
                <Link href="/docs/sizing#height">
                  <code>height</code> prop
                </Link>
                , not a token.
              </>
            ),
          },
        ]}
      />
    </DocsPage>
  );
}
