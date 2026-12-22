import type { Metadata } from "next";
import Link from "next/link";
import { DocsPage, DocsSection, DocsTable, Keys } from "@/components/docs/docs-page";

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
              "Enter the cells at the active cell, or at the first cell when none is active. Tab again leaves them.",
            ],
            [
              <Keys key="keys">Arrow keys</Keys>,
              "Move the active cell and the selection by one cell. They stop at the edges of the grid.",
            ],
            [
              <Keys key="keys">Enter</Keys>,
              "Move down one row. On a button or link inside a cell, Enter works that control instead.",
            ],
            [
              <Keys key="keys">Shift + Arrow keys</Keys>,
              "Extend the selected range from its starting cell. The grid scrolls along.",
            ],
            [<Keys key="keys">Escape</Keys>, "Clear the active cell and the selection."],
          ]}
        />
      </DocsSection>

      <DocsSection title="Edit">
        <DocsTable
          head={KEY_HEAD}
          rows={[
            [
              <Keys key="keys">F2</Keys>,
              "Open the editor of the active cell when its column is editable.",
            ],
            [
              "Any character",
              "Open the text or number editor of the active cell and replace its value. Input methods work too.",
            ],
            [
              <Keys key="keys">Space</Keys>,
              "Tick or untick the active checkbox cell. Only checkbox columns toggle; in a text cell Space types a space, like any other character.",
            ],
            [
              <Keys key="keys">Enter</Keys>,
              "In a built-in editor: validate and save. An invalid value keeps the editor open.",
            ],
            [
              <Keys key="keys">Escape</Keys>,
              "In a built-in editor: close without saving and return to the cell.",
            ],
            [
              <Keys key="keys">Tab</Keys>,
              "In a built-in editor: leave the cell and save the value as it is, like a click outside it. An invalid value stays as an error.",
            ],
          ]}
        />
        <p>
          A custom editor decides about these keys itself. See{" "}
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
              "Redo the step you undid.",
            ],
          ]}
        />
      </DocsSection>

      <DocsSection title="Column headers">
        <p>
          <Keys>Tab</Keys> reaches the sort button and the menu button of every column before it
          reaches the cells.
        </p>
        <DocsTable
          head={KEY_HEAD}
          rows={[
            [
              <>
                <Keys>Enter</Keys> or <Keys>Space</Keys>
              </>,
              "On the header text: change the sorting. On the dots: open the column menu.",
            ],
            [<Keys key="keys">Enter</Keys>, "In the filter or width field: apply the value."],
            [<Keys key="keys">Escape</Keys>, "In the menu: close it and return to its button."],
          ]}
        />
        <p>
          The menu also pins, moves, hides and resizes a column, so none of this needs a mouse. See{" "}
          <Link href="/docs/columns">Columns</Link>.
        </p>
      </DocsSection>

      <DocsSection title="Cancel a drag">
        <p>
          <Keys>Escape</Keys> ends a fill or a column move without changing anything, and gives a
          column you are resizing its earlier width back.
        </p>
      </DocsSection>

      <DocsSection title="When shortcuts are ignored">
        <p>The grid leaves keys alone in these cases:</p>
        <ul>
          <li>
            Focus is in a text input, a select or other editable text, or anywhere in a custom
            editor, including menus it opens outside the cell.
          </li>
          <li>An input method is composing text, such as Vietnamese, Japanese or Chinese.</li>
          <li>A control inside a cell has already handled the key.</li>
        </ul>
      </DocsSection>
    </DocsPage>
  );
}
