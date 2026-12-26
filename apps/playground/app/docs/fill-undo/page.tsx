import type { ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection } from "@/components/docs/docs-page";
import { Keys } from "@/components/keys";
import { Kbd } from "@/components/ui/kbd";
import { Details } from "@/components/docs/details";
import { FillTour } from "@/components/docs/fill-tour";
import { GridSketch, type GridSketchProps, type SketchCell } from "@/components/docs/grid-sketch";
import { BeforeAfter, PictureList } from "@/components/docs/picture-list";
import { DemoTabs } from "@/components/docs/demo-tabs";
import { fillCode } from "@/components/demos/demo-code";

export const metadata: Metadata = {
  title: "Fill and undo",
  description: "Drag to fill a range in Gridly, and undo or redo edits, pastes, cuts and fills.",
};

const keyCode = `const [rows, setRows] = useState(initialRows);
const [dataset, setDataset] = useState(0);

function loadRows(next: Member[]) {
  setRows(next);
  // A new key mounts a new grid and form, with an empty undo history.
  setDataset((current) => current + 1);
}

return (
  <Grid
    key={dataset}
    data={rows}
    columns={columns}
    getRowId={(row) => row.id}
    onSubmit={({ data }) => setRows(data)}
  />
);`;

const nameTeam: GridSketchProps["columns"] = [{ label: "Name" }, { label: "Team" }];
const nameScore: GridSketchProps["columns"] = [
  { label: "Name", width: 48 },
  { label: "Score", width: 52, align: "right" },
];

const selected = (text: string): SketchCell => ({ text, mark: "selected" });
const target = (text: string): SketchCell => ({ text, mark: "target" });
const changed = (text: string): SketchCell => ({ text, mark: "changed" });
const readonly = (text: string): SketchCell => ({ text, mark: "readonly" });
const filled = (step: number): SketchCell => ({
  text: "Data",
  mark: ["selected", "changed"],
  step,
});

/** A drawing with a short line under it. */
function Labelled({ label, ...sketch }: GridSketchProps & { label: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <GridSketch {...sketch} />
      <span className="text-sm font-semibold">{label}</span>
    </div>
  );
}

const fillPictures = [
  {
    title: "Drag the handle",
    caption: "One cell copies up, down, left or right. One step.",
    wide: true,
    art: (
      <BeforeAfter
        before={
          <GridSketch
            columns={nameTeam}
            rows={[
              ["Ada", { text: "Data", mark: ["active", "selected"] }],
              ["Bo", target("Ops")],
              ["Cy", target("Web")],
              ["Di", target("QA")],
            ]}
            handle={[0, 1]}
            arrow={{ from: [0, 1, 0.82, 1], to: [3, 1, 0.82, 0.6] }}
            pointer={[3, 1, 0.82, 0.65]}
          />
        }
        after={
          <GridSketch
            columns={nameTeam}
            rows={[
              ["Ada", { text: "Data", mark: ["active", "selected"] }],
              ["Bo", filled(0)],
              ["Cy", filled(1)],
              ["Di", filled(2)],
            ]}
            handle={[3, 1]}
          />
        }
      />
    ),
  },
  {
    title: "Series count on",
    caption: "Two or more numbers with a steady step, or dates.",
    art: (
      <GridSketch
        columns={[{ label: "Name" }, { label: "Round", align: "right" }]}
        rows={[
          ["Ada", selected("1")],
          ["Bo", selected("2")],
          ["Cy", target("3")],
          ["Di", target("4")],
        ]}
        handle={[1, 1]}
        arrow={{ from: [1, 1, 0.3, 1], to: [3, 1, 0.3, 0.7] }}
      />
    ),
  },
  {
    title: "Text repeats",
    caption: "Any other pattern starts again from its first cell.",
    art: (
      <GridSketch
        columns={nameTeam}
        rows={[
          ["Ada", selected("Data")],
          ["Bo", selected("Ops")],
          ["Cy", target("Data")],
          ["Di", target("Ops")],
        ]}
        handle={[1, 1]}
        arrow={{ from: [1, 1, 0.82, 1], to: [3, 1, 0.82, 0.7] }}
      />
    ),
  },
  {
    title: "Invalid is marked",
    caption: "Written anyway, with its reason.",
    art: (
      <GridSketch
        columns={[{ label: "Team" }, { label: "Score", align: "right" }]}
        rows={[
          [selected("Data"), { text: "Data", mark: ["selected", "invalid", "changed"] }],
          ["Ops", "78"],
          ["Web", "88"],
          ["QA", "64"],
        ]}
        handle={[0, 1]}
      />
    ),
  },
  {
    title: "Protected cells stay",
    caption: "Locked cells and filtered-out rows are left alone.",
    art: (
      <GridSketch
        columns={[
          { label: "Team", width: 56 },
          { label: "ID", width: 44 },
          { label: "Role", width: 56 },
        ]}
        rows={[
          [selected("Data"), { text: "7", mark: ["readonly", "selected"] }, selected("Dev")],
          [target("Data"), readonly("8"), target("Dev")],
          [target("Data"), readonly("9"), target("Dev")],
          [target("Data"), readonly("10"), target("Dev")],
        ]}
        handle={[0, 2]}
        arrow={{ from: [0, 2, 0.8, 1], to: [3, 2, 0.8, 0.7] }}
      />
    ),
  },
  {
    title: "Changed your mind?",
    caption: (
      <>
        <Keys>Escape</Keys> cancels the drag.
      </>
    ),
    art: (
      <div className="flex flex-col items-center gap-2">
        <GridSketch
          columns={nameTeam}
          rows={[
            ["Ada", selected("Data")],
            ["Bo", target("Ops")],
            ["Cy", target("Web")],
          ]}
          handle={[0, 1]}
          pointer={[2, 1, 0.7, 0.4]}
        />
        <Kbd className="h-8 px-2.5 text-sm font-semibold">Esc</Kbd>
      </div>
    ),
  },
];

const historySteps = [
  {
    title: "1. Edit",
    caption: "One step.",
    art: (
      <GridSketch
        columns={nameScore}
        rows={[
          ["Ada", { text: "95", mark: ["active", "changed"] }],
          ["Bo", "78"],
          ["Cy", "88"],
        ]}
      />
    ),
  },
  {
    title: "2. Paste",
    caption: "One step. A cut too.",
    art: (
      <GridSketch
        columns={nameScore}
        rows={[
          ["Ada", changed("95")],
          [
            { text: "Eve", mark: ["selected", "changed"] },
            { text: "81", mark: ["selected", "changed"] },
          ],
          ["Cy", "88"],
        ]}
      />
    ),
  },
  {
    title: "3. Fill",
    caption: "One step.",
    art: (
      <GridSketch
        columns={nameScore}
        rows={[
          ["Ada", { text: "95", mark: ["selected", "changed"] }],
          [changed("Eve"), { text: "95", mark: ["selected", "changed"] }],
          ["Cy", { text: "95", mark: ["selected", "changed"] }],
        ]}
        handle={[2, 1]}
      />
    ),
  },
];

const conflictPicture = [
  {
    title: "Your app wins",
    caption: "If your app changed a cell, undo of that step writes nothing.",
    wide: true,
    art: (
      <BeforeAfter
        before={
          <Labelled
            label="Your app writes QA"
            columns={nameTeam}
            rows={[
              ["Ada", { text: "QA", mark: "active" }],
              ["Bo", "Ops"],
            ]}
          />
        }
        after={
          <Labelled
            label={
              <>
                Then <Keys>Ctrl/Cmd + Z</Keys>
              </>
            }
            columns={nameTeam}
            rows={[
              ["Ada", { text: "QA", mark: "active" }],
              ["Bo", "Ops"],
            ]}
            error={["Undo unavailable:", "the data has changed"]}
          />
        }
      />
    ),
  },
];

export default function FillUndoDocsPage() {
  return (
    <DocsPage title="Fill and undo" lead="Drag to copy a value or continue a series. Undo with a key.">
      <DocsSection title="Try it">
        <DemoCaption>Start from the selected Team cell.</DemoCaption>
        <DemoTabs
          label="Fill and undo"
          title="members.tsx"
          code={fillCode}
        >
          <FillTour />
        </DemoTabs>
      </DocsSection>

      <DocsSection title="Drag to fill">
        <PictureList columns={2} items={fillPictures} />
        <p>
          Hold <Keys>Ctrl/Cmd</Keys> when you let go to turn it around: one number or date counts up,
          and a series repeats instead.
        </p>
        <p>
          Keyboard: copy a value, select a range and paste. One value fills the whole selection.
        </p>
        <Details summary="No handle?">
          The handle sits bottom-right and needs a mouse, pen or finger. It shows only when one
          range is selected, it has an editable column, and no editor is open. The grid scrolls at
          its edge, and a release is one change to the draft.
        </Details>
      </DocsSection>

      <DocsSection title="Undo and redo">
        <PictureList ordered items={historySteps} />
        <div className="flex flex-col gap-1 rounded-lg bg-secondary/60 px-3 py-2.5 leading-relaxed">
          <p>
            <span aria-hidden="true">← </span>Undo: <Keys>Ctrl/Cmd + Z</Keys>
          </p>
          <p>
            <span aria-hidden="true">→ </span>Redo: <Keys>Ctrl/Cmd + Shift + Z</Keys> or{" "}
            <Keys>Ctrl/Cmd + Y</Keys>
          </p>
        </div>
        <p>
          <strong>Not undone:</strong> sorting, filtering, selection and column changes. The last
          100 steps are kept; a new edit clears redo.
        </p>
        <Details summary="More on undo">
          Steps also reach filtered-out rows; the first visible changed cell becomes active. An open
          editor keeps these keys for its input. For buttons, use <code>form.undo()</code> and{" "}
          <code>form.redo()</code>; see{" "}
          <Link href="/docs/bulk-edit#undo-and-redo-buttons">Undo and redo buttons</Link>. The
          history belongs to the form, <code>Grid</code>&apos;s own or your <code>useGridForm</code>
          , so change the <code>key</code> of the component that holds it: undo cannot reach the
          previous dataset. What a paste or cut may change is in{" "}
          <Link href="/docs/selection-clipboard">Selection &amp; clipboard</Link>.
        </Details>
      </DocsSection>

      <DocsSection title="When your app changes the data">
        <PictureList items={conflictPicture} />
        <p>Same for redo, or a removed row or column. The step is dropped.</p>
        <Details summary="Rejected edits">
          Older steps stay available. The grid shows an error for the dropped one. An edit your app
          did not write back to <code>data</code> is skipped. Replacing <code>data</code> with equal
          values keeps the history. Objects such as <code>Date</code> match only while they are the
          same object.
        </Details>
      </DocsSection>

      <DocsSection title="Start with an empty history">
        <p>
          New dataset? Change the <code>key</code> to drop the history.
        </p>
        <CodeBlock title="dataset.tsx" code={keyCode} />
      </DocsSection>
    </DocsPage>
  );
}
