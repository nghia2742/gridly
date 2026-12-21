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
          On a touch screen, tap a cell, then tap it again to edit it. With a keyboard, press{" "}
          <Keys>Tab</Keys> until a cell has focus and move with the arrow keys.
        </DemoCaption>
        <DirectoryGridDemo />
      </DocsSection>

      <DocsSection title="Name the grid">
        <p>
          Give every grid a name with <code>aria-label</code> or <code>aria-labelledby</code>, so a
          screen reader can tell several on a page apart. Gridly adds no default name. When both are
          set, <code>aria-labelledby</code> wins.
        </p>
        <CodeBlock title="named-grid.tsx" code={nameCode} />
      </DocsSection>

      <DocsSection title="What screen readers get">
        <ul>
          <li>
            The table is a <code>grid</code> with the full number of rows, and each row has its real
            position, although only the visible ones are in the page. Virtualized columns work the
            same way.
          </li>
          <li>
            Selected cells have <code>aria-selected</code>, sorted headers <code>aria-sort</code>.
          </li>
          <li>
            An invalid cell has <code>aria-invalid</code> and, while active, is described by its
            message. A cell being checked on a server has <code>aria-busy</code>.
          </li>
          <li>
            Error counts and clipboard problems are announced. In the error list every entry is a
            button that moves focus to its cell.
          </li>
          <li>
            Among the cells there is one tab stop, so <Keys>Tab</Keys> does not walk through thousands
            of them. All keys are in <Link href="/docs/keyboard">Keyboard shortcuts</Link>.
          </li>
        </ul>
        <p>
          Changed and invalid cells are marked by shape as well as color, and the default colors keep
          text readable in both <Link href="/docs/theming">light and dark mode</Link>. In your own{" "}
          <Link href="/docs/custom-cells">cells and editors</Link>, labels and focus are up to you.
        </p>
      </DocsSection>

      <DocsSection title="Touch">
        <DocsTable
          head={["Gesture", "What it does"]}
          rows={[
            ["Tap", "Select a cell. On a read-only cell it never opens an editor."],
            [
              "Tap the active cell, or double-tap",
              "Open its editor. A checkbox cell toggles instead.",
            ],
            ["Swipe", "Scroll, without selecting anything."],
            [
              "Press and hold, then drag",
              "Select a range. Near an edge the grid scrolls along.",
            ],
            ["Drag the fill handle", "Fill, as with a mouse."],
            ["Drag the edge of a header", "Resize the column."],
          ]}
        />
        <p>
          On touch screens the stylesheet makes rows at least 44 px high and the handles easier to
          hit. Headers cannot be dragged to a new place by touch: use Move left and Move right in the{" "}
          <Link href="/docs/columns">column menu</Link>. To change a range, press and hold again.
        </p>
      </DocsSection>

      <DocsSection title="Input methods">
        <p>
          Typing on a cell opens its editor, also when the first key starts a composition, as with
          Vietnamese Telex, Japanese or Chinese. The <Keys>Enter</Keys> that confirms composed text
          does not save the cell, and <Keys>Escape</Keys> cancels only the composition; the next{" "}
          <Keys>Enter</Keys> saves.
        </p>
      </DocsSection>

      <DocsSection title="What is not tested">
        <p>
          Touch and composition are tested with Chromium&apos;s emulation, not with real phones,
          tablets, on-screen keyboards or input methods, and no screen reader is part of the
          automated tests. If something does not work on your device, please open an issue with the
          device, system and browser.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
