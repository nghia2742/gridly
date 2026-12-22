import type { Metadata } from "next";
import Link from "next/link";
import { DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";
import { Keys } from "@/components/keys";

export const metadata: Metadata = {
  title: "Keyboard shortcuts",
  description: "Every key Gridly handles for moving, selecting, editing, clipboard and history.",
};

const KEY_HEAD: [string, string] = ["Keys", "What they do"];

export default function KeyboardDocsPage() {
  return (
    <DocsPage
      title="Keyboard shortcuts"
      lead="Every key the grid handles. They work while focus is on a cell; a click or Tab puts it there."
    >
      <DocsSection title="Move and select">
        <DocsTable
          head={KEY_HEAD}
          rows={[
            [
              <Keys key="keys">Tab</Keys>,
              "Enter the cells at the active cell, or the first cell if none. Tab again leaves them.",
            ],
            [
              <Keys key="keys">Arrow keys</Keys>,
              "Move the active cell and selection one cell. They stop at the grid edges.",
            ],
            [
              <Keys key="keys">Enter</Keys>,
              "Move down one row. On a button or link in a cell, it works that control instead.",
            ],
            [
              <Keys key="keys">Shift + Arrow keys</Keys>,
              "Extend the range from its starting cell. The grid scrolls along.",
            ],
            [<Keys key="keys">Escape</Keys>, "Clear the active cell and selection."],
          ]}
        />
      </DocsSection>

      <DocsSection title="Edit">
        <DocsTable
          head={KEY_HEAD}
          rows={[
            [
              <Keys key="keys">F2</Keys>,
              "Open the active cell's editor, if its column is editable.",
            ],
            [
              "Any character",
              "Open the active cell's text or number editor, replacing the value. Input methods work too.",
            ],
            [
              <Keys key="keys">Space</Keys>,
              "Tick or untick the active checkbox cell. Only checkbox columns toggle; in a text cell, Space types a space like any character.",
            ],
            [
              <Keys key="keys">Enter</Keys>,
              "Built-in editor: validate and save. An invalid value keeps it open.",
            ],
            [
              <Keys key="keys">Escape</Keys>,
              "Built-in editor: close without saving, back to the cell.",
            ],
            [
              <Keys key="keys">Tab</Keys>,
              "Built-in editor: leave the cell, saving the value as is, like clicking outside. An invalid value stays as an error.",
            ],
          ]}
        />
        <p>
          A custom editor decides what these keys do. See{" "}
          <Link href="/docs/custom-cells">Custom cells &amp; editors</Link>.
        </p>
      </DocsSection>

      <DocsSection title="Clipboard and history">
        <DocsTable
          head={KEY_HEAD}
          rows={[
            [<Keys key="keys">Ctrl/Cmd + C</Keys>, "Copy the selected cells."],
            [
              <Keys key="keys">Ctrl/Cmd + X</Keys>,
              "Copy the selected cells, then clear the editable ones.",
            ],
            [
              <Keys key="keys">Ctrl/Cmd + V</Keys>,
              "Paste, starting at the top-left cell of the selection.",
            ],
            [<Keys key="keys">Ctrl/Cmd + Z</Keys>, "Undo the last edit, cut, paste or fill."],
            [
              <>
                <Keys>Ctrl/Cmd + Shift + Z</Keys> or <Keys>Ctrl/Cmd + Y</Keys>
              </>,
              "Redo the undone step.",
            ],
          ]}
        />
      </DocsSection>

      <DocsSection title="Column headers">
        <p>
          <Keys>Tab</Keys> reaches every column&apos;s sort and menu buttons before the cells.
        </p>
        <DocsTable
          head={KEY_HEAD}
          rows={[
            [
              <>
                <Keys>Enter</Keys> or <Keys>Space</Keys>
              </>,
              "On the header text: change sorting. On the dots: open the column menu.",
            ],
            [<Keys key="keys">Enter</Keys>, "In the filter or width field: apply the value."],
            [<Keys key="keys">Escape</Keys>, "In the menu: close it and return to its button. From All columns: go back first."],
          ]}
        />
        <p>
          The menu also pins, moves, hides and resizes columns, so none of this needs a mouse. See{" "}
          <Link href="/docs/columns">Columns</Link>.
        </p>
      </DocsSection>

      <DocsSection title="Cancel a drag">
        <p>
          <Keys>Escape</Keys> cancels a fill or column move, changing nothing. A column being
          resized gets its earlier width back.
        </p>
      </DocsSection>

      <DocsSection title="When shortcuts are ignored">
        <p>The grid ignores keys when:</p>
        <ul>
          <li>
            Focus is in a text input, select or other editable text, or anywhere in a custom editor,
            including its menus outside the cell.
          </li>
          <li>An input method is composing text, such as Vietnamese, Japanese or Chinese.</li>
          <li>A control inside a cell has handled the key.</li>
        </ul>
      </DocsSection>
    </DocsPage>
  );
}
