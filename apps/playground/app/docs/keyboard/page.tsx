import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { DocsPage, DocsSection } from "@/components/docs/docs-page";
import {
  clipboardKeysCode,
  editKeysCode,
  findKeysCode,
  headerKeysCode,
  moveKeysCode,
} from "@/components/demos/demo-code";
import { DemoTabs } from "@/components/docs/demo-tabs";
import {
  ClipboardKeysDemo,
  EditKeysDemo,
  FindKeysDemo,
  HeaderKeysDemo,
  MoveKeysDemo,
} from "@/components/docs/key-demos";
import { KeyPractice } from "@/components/docs/key-practice";
import { ShortcutList } from "@/components/docs/shortcut-list";
import { shortcuts } from "@/components/docs/shortcuts";
import { Keys } from "@/components/keys";

export const metadata: Metadata = {
  title: "Keyboard shortcuts",
  description:
    "Every key Gridly handles for moving, selecting, editing, clipboard, history, rows and find.",
};

/** A grid to try a section's keys on. Without a keyboard there is nothing to press. */
function Try({
  label,
  hint,
  code,
  children,
}: {
  label: string;
  hint: string;
  code: string;
  children: ReactNode;
}) {
  return (
    <div className="pointer-coarse:hidden">
      <p>{hint}</p>
      <DemoTabs label={label} title="example.tsx" code={code}>
        {children}
      </DemoTabs>
    </div>
  );
}

export default function KeyboardDocsPage() {
  return (
    <DocsPage
      title="Keyboard shortcuts"
      lead={
        <>
          Every key Gridly handles.
          {/* The tables are for a keyboard only, like this sentence about them. */}
          <span className="pointer-coarse:hidden">
            {" "}
            Try each on its table, and the list ticks off what you press.
          </span>
        </>
      }
    >
      <KeyPractice>
        <DocsSection title="Move and select">
          <Try
            label="Try moving"
            hint="Click a cell, then press the arrow keys, End or Page Down. Hold Shift to select."
            code={moveKeysCode}
          >
            <MoveKeysDemo />
          </Try>
          <ShortcutList items={shortcuts.move} />
        </DocsSection>

        <DocsSection title="Edit">
          <Try
            label="Try editing"
            hint="Click a task and type. Try Space on a checkbox, Alt + Enter in Notes, Ctrl or ⌘ + Enter on a link."
            code={editKeysCode}
          >
            <EditKeysDemo />
          </Try>
          <ShortcutList title="On a cell" items={shortcuts.edit} />
          <ShortcutList title="In an open editor" items={shortcuts.editor} />
          <ShortcutList title="In a list of choices, such as Tags" items={shortcuts.list} />
          <p>
            In a rating cell, arrows or digits set the value, and <Keys>Home</Keys> or{" "}
            <Keys>End</Keys> jumps to 0 or the top. A person column uses the list of choices.
          </p>
          <p>
            A custom editor decides what its keys do. See{" "}
            <Link href="/docs/custom-cells">Custom cells</Link>.
          </p>
        </DocsSection>

        <DocsSection title="Clipboard and history">
          <Try
            label="Try the clipboard"
            hint="Copy the two selected cells, move down, paste, then undo."
            code={clipboardKeysCode}
          >
            <ClipboardKeysDemo />
          </Try>
          <ShortcutList items={shortcuts.clipboard} />
        </DocsSection>

        <DocsSection title="Find and replace">
          <Try
            label="Try finding"
            hint="Click a cell, press Ctrl or ⌘ + F, type Platform and press Enter."
            code={findKeysCode}
          >
            <FindKeysDemo />
          </Try>
          <ShortcutList items={shortcuts.find} />
          <p>
            More: <Link href="/docs/find">Find and replace</Link>.
          </p>
        </DocsSection>

        <DocsSection title="Column headers">
          <Try
            label="Try the headers"
            hint="Click a header to sort, then use Tab and Enter. Drag a header and press Esc to cancel."
            code={headerKeysCode}
          >
            <HeaderKeysDemo />
          </Try>
          <ShortcutList items={shortcuts.header} />
          <p>
            The menu also pins, moves, hides and resizes, so none of it needs a mouse. See{" "}
            <Link href="/docs/columns">Columns</Link>.
          </p>
        </DocsSection>

        <DocsSection title="Cancel a drag">
          <ShortcutList items={shortcuts.drag} />
          <p className="pointer-coarse:hidden">
            Try it on the tables above: drag a header, or the small square of a selected cell.
          </p>
        </DocsSection>
      </KeyPractice>

      <DocsSection title="When shortcuts are ignored">
        <ul>
          <li>You are typing in a field, or in a custom editor and its menus.</li>
          <li>An input method is composing, as for Vietnamese, Japanese or Chinese.</li>
          <li>A control inside the cell has already handled the key.</li>
        </ul>
      </DocsSection>
    </DocsPage>
  );
}
