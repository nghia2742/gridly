import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection, DocsTable, Keys } from "@/components/docs/docs-page";
import { DirectoryGridDemo } from "@/components/demos/directory-grid";

export const metadata: Metadata = {
  title: "Touch and accessibility",
  description:
    "Name a Gridly grid for screen readers, use it by touch, and type into it with an input method.",
};

const nameCode = `// A name only screen readers get:
<Grid {...props} aria-label="Team members" />

// Or point at a heading that is already on the page:
<h2 id="members-title">Team members</h2>
<Grid {...props} aria-labelledby="members-title" />`;

export default function AccessibilityDocsPage() {
  return (
    <DocsPage
      title="Touch and accessibility"
      lead="The grid works with a keyboard, a screen reader and a finger. You add one thing: its name."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          On a touch screen, tap a cell, then tap it again to edit. With a keyboard, press{" "}
          <Keys>Tab</Keys> to reach a cell, then use the arrow keys.
        </DemoCaption>
        <DirectoryGridDemo />
      </DocsSection>

      <DocsSection title="Name the grid">
        <p>
          Name every grid, so screen readers can tell grids apart. Gridly adds no default name, and{" "}
          <code>aria-labelledby</code> wins over <code>aria-label</code>.
        </p>
        <CodeBlock title="named-grid.tsx" code={nameCode} />
      </DocsSection>

      <DocsSection title="What screen readers get">
        <DocsTable
          head={["Part", "What they get"]}
          rows={[
            [
              "Table",
              <>
                A <code>grid</code> with the full row count, virtualized columns counted too.
              </>,
            ],
            ["Row", "Its real position, although only visible rows are in the page."],
            ["Selected cell", <code key="selected">aria-selected</code>],
            ["Sorted header", <code key="sort">aria-sort</code>],
            [
              "Invalid cell",
              <>
                <code>aria-invalid</code>, and its message while the cell is active.
              </>,
            ],
            ["Cell being checked on a server", <code key="busy">aria-busy</code>],
            ["Error counts and clipboard problems", "An announcement."],
            ["Error list entry", "A button that moves focus to its cell."],
            [
              <Keys key="tab">Tab</Keys>,
              <>
                One tab stop among the cells. See{" "}
                <Link href="/docs/keyboard">all keys</Link>.
              </>,
            ],
          ]}
        />
        <p>
          Changed and invalid cells are marked by shape as well as color. The default colors keep
          text readable in <Link href="/docs/theming#light-and-dark-mode">light and dark mode</Link>.
        </p>
        <p>
          In your own <Link href="/docs/custom-cells">cells and editors</Link>, labels and focus are
          up to you.
        </p>
      </DocsSection>

      <DocsSection title="Touch">
        <DocsTable
          head={["Gesture", "What it does"]}
          rows={[
            ["Tap", "Selects a cell. A read-only cell never opens an editor."],
            [
              "Tap the active cell, or double-tap",
              "Opens its editor. A checkbox cell toggles instead.",
            ],
            ["Swipe", "Scrolls, without selecting."],
            ["Press and hold, then drag", "Selects a range. The grid scrolls near an edge."],
            ["Drag the fill handle", "Fills, as with a mouse."],
            ["Drag the edge of a header", "Resizes the column."],
          ]}
        />
        <p>
          The stylesheet makes rows at least 44 px high and handles easier to hit on touch screens.
          To change a range, press and hold again.
        </p>
        <p>
          Headers cannot be dragged by touch: move columns from the{" "}
          <Link href="/docs/columns#order">column menu</Link>.
        </p>
      </DocsSection>

      <DocsSection title="Input methods">
        <p>
          Typing on a cell opens its editor, also with Vietnamese Telex, Japanese or Chinese input.
        </p>
        <p>
          The <Keys>Enter</Keys> that confirms composed text does not save; the next one does.{" "}
          <Keys>Escape</Keys> cancels only the composition.
        </p>
      </DocsSection>

      <DocsSection title="What is not tested">
        <p>
          Touch and composition are tested with Chromium&apos;s emulation, not with real phones,
          tablets, on-screen keyboards or input methods.
        </p>
        <p>
          No screen reader is part of the automated tests. If something fails on your device, please
          open an issue with the device, system and browser.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
