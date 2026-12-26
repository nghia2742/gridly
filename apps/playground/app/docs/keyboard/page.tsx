import type { Metadata } from "next";
import Link from "next/link";
import { DocsPage, DocsSection } from "@/components/docs/docs-page";
import { keyTryoutCode } from "@/components/demos/demo-code";
import { DemoTabs } from "@/components/docs/demo-tabs";
import { KeyTryout } from "@/components/docs/key-tryout";
import { ShortcutList } from "@/components/docs/shortcut-list";
import { shortcuts } from "@/components/docs/shortcuts";

export const metadata: Metadata = {
  title: "Keyboard shortcuts",
  description:
    "Every key Gridly handles for moving, selecting, editing, clipboard, history, rows and find.",
};

export default function KeyboardDocsPage() {
  return (
    <DocsPage title="Keyboard shortcuts" lead="Click a cell first. Then every key here works.">
      {/* Without a keyboard there is nothing to press. */}
      <DemoTabs
        label="Try the keys"
        title="members.tsx"
        code={keyTryoutCode}
        className="mt-8 pointer-coarse:hidden"
      >
        <KeyTryout />
      </DemoTabs>

      <DocsSection title="Move and select">
        <ShortcutList items={shortcuts.move} />
      </DocsSection>

      <DocsSection title="Edit">
        <ShortcutList title="On a cell" items={shortcuts.edit} />
        <ShortcutList title="In an open editor" items={shortcuts.editor} />
        <p>
          A custom editor decides what its keys do. See{" "}
          <Link href="/docs/custom-cells">Custom cells &amp; editors</Link>.
        </p>
      </DocsSection>

      <DocsSection title="Clipboard and history">
        <ShortcutList items={shortcuts.clipboard} />
      </DocsSection>

      <DocsSection title="Find and replace">
        <ShortcutList items={shortcuts.find} />
        <p>
          More: <Link href="/docs/sorting-filtering#find-and-replace">Find and replace</Link>.
        </p>
      </DocsSection>

      <DocsSection title="Column headers">
        <ShortcutList items={shortcuts.header} />
        <p>
          The menu also pins, moves, hides and resizes, so none of it needs a mouse. See{" "}
          <Link href="/docs/columns">Columns</Link>.
        </p>
      </DocsSection>

      <DocsSection title="Cancel a drag">
        <ShortcutList items={shortcuts.drag} />
      </DocsSection>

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
