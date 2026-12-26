import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { Details } from "@/components/docs/details";
import { DemoCaption, DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";
import { Keys } from "@/components/keys";
import { GridSketch, type GridSketchProps, type SketchCell } from "@/components/docs/grid-sketch";
import { BeforeAfter, PictureList } from "@/components/docs/picture-list";
import { SelectionTour } from "@/components/docs/selection-tour";
import { DemoTabs } from "@/components/docs/demo-tabs";
import { selectionDemoCode } from "@/components/demos/demo-code";

export const metadata: Metadata = {
  title: "Selection and clipboard",
  description: "Select cells in Gridly, and copy, cut and paste to and from a spreadsheet.",
};

const stateCode = `import { useState } from "react";
import {
  Grid,
  type CellAddress,
  type GridCellSelectionState,
  type GridColumnDef,
} from "@niano/gridly";

type Member = { id: string; name: string };

const columns: GridColumnDef<Member>[] = [{ id: "name", header: "Name" }];

export function MembersGrid({ rows }: { rows: Member[] }) {
  const [activeCell, setActiveCell] = useState<CellAddress | null>(null);
  const [cellSelection, setCellSelection] =
    useState<GridCellSelectionState>([]);

  return (
    <Grid
      data={rows}
      columns={columns}
      getRowId={(row) => row.id}
      activeCell={activeCell}
      onActiveCellChange={setActiveCell}
      cellSelection={cellSelection}
      onCellSelectionChange={setCellSelection}
    />
  );
}`;

const nameTeam: GridSketchProps["columns"] = [{ label: "Name" }, { label: "Team" }];
const nameTeamScore: GridSketchProps["columns"] = [
  { label: "Name", width: 60 },
  { label: "Team", width: 60 },
  { label: "Score", width: 60, align: "right" },
];

const selected = (text: string): SketchCell => ({ text, mark: "selected" });
const active = (text: string): SketchCell => ({ text, mark: ["active", "selected"] });
const changed = (text: string): SketchCell => ({ text, mark: "changed" });

/** A drawing with a word under it. */
function Part({ label, ...sketch }: GridSketchProps & { label: string }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <GridSketch {...sketch} />
      <span className="text-sm font-semibold">{label}</span>
    </div>
  );
}

const selectionPictures = [
  {
    title: "Active cell, selection",
    caption: "Ring: focus. Tint: what copy, cut, paste and fill use.",
    wide: true,
    art: (
      <div className="flex flex-wrap items-start justify-center gap-x-10 gap-y-5">
        <Part
          label="Active cell"
          columns={nameTeam}
          rows={[
            ["Ada", "Data"],
            ["Bo", { text: "Ops", mark: "active" }],
            ["Cy", "Web"],
          ]}
        />
        <Part
          label="Selection"
          columns={nameTeam}
          rows={[
            [active("Ada"), selected("Data")],
            [selected("Bo"), selected("Ops")],
            ["Cy", "Web"],
          ]}
        />
      </div>
    ),
  },
  {
    title: "Drag a range",
    caption: (
      <>
        Or <Keys>Shift</Keys> + click the far corner, or <Keys>Shift + Arrow keys</Keys>. Scrolls at
        the edge.
      </>
    ),
    art: (
      <GridSketch
        columns={[{ label: "Name" }, { label: "Team", width: 92 }]}
        rows={[
          [active("Ada"), selected("Data")],
          [selected("Bo"), selected("Ops")],
          [selected("Cy"), selected("Web")],
          ["Di", "QA"],
        ]}
        arrow={{ from: [0, 0, 0.9], to: [2, 1, 0.8] }}
        pointer={[2, 1, 0.82, 0.55]}
      />
    ),
  },
  {
    title: "Several ranges",
    caption: (
      <>
        <Keys>Ctrl/Cmd</Keys> + click or drag. On a selected cell, it removes it.
      </>
    ),
    art: (
      <GridSketch
        columns={nameTeam}
        rows={[
          [selected("Ada"), "Data"],
          [selected("Bo"), "Ops"],
          ["Cy", "Web"],
          ["Di", active("QA")],
        ]}
        pointer={[3, 1, 0.7, 0.55]}
      />
    ),
  },
  {
    title: "Tap a cell",
    caption: "Tap again to edit. A swipe scrolls.",
    art: (
      <GridSketch
        columns={nameTeam}
        rows={[
          ["Ada", "Data"],
          ["Bo", active("Ops")],
          ["Cy", "Web"],
          ["Di", "QA"],
        ]}
        touch={[1, 1, 0.7]}
      />
    ),
  },
  {
    title: "Hold, then drag",
    caption: "By touch: hold half a second, then drag.",
    art: (
      <GridSketch
        columns={nameTeam}
        rows={[
          ["Ada", active("Data")],
          ["Bo", selected("Ops")],
          ["Cy", selected("Web")],
          ["Di", "QA"],
        ]}
        arrow={{ from: [0, 1, 0.75], to: [2, 1, 0.75] }}
        touch={[2, 1, 0.75, 0.75]}
      />
    ),
  },
];

const pastePictures = [
  {
    title: "Paste from spreadsheets",
    caption: "Starts at the selection's top-left.",
    wide: true,
    art: (
      <BeforeAfter
        before={
          <GridSketch
            columns={[
              { label: "A", width: 56 },
              { label: "B", width: 56 },
            ]}
            rows={[
              [
                { text: "Eve", mark: "target" },
                { text: "QA", mark: "target" },
              ],
              [
                { text: "Fay", mark: "target" },
                { text: "Web", mark: "target" },
              ],
            ]}
          />
        }
        after={
          <GridSketch
            columns={nameTeamScore}
            rows={[
              ["Ada", "Data", "92"],
              [
                { text: "Eve", mark: ["active", "selected", "changed"] },
                { text: "QA", mark: ["selected", "changed"] },
                "78",
              ],
              [
                { text: "Fay", mark: ["selected", "changed"] },
                { text: "Web", mark: ["selected", "changed"] },
                "88",
              ],
            ]}
          />
        }
      />
    ),
  },
  {
    title: "One value fills all",
    caption: "Select a range, then paste. A block repeats if it fits exactly.",
    art: (
      <GridSketch
        columns={nameTeam}
        rows={[
          ["Ada", { text: "QA", mark: ["active", "selected", "changed"] }],
          ["Bo", { text: "QA", mark: ["selected", "changed"] }],
          ["Cy", { text: "QA", mark: ["selected", "changed"] }],
        ]}
      />
    ),
  },
  {
    title: "Extra is dropped",
    caption: "Past the last row or column, unless the grid may add rows.",
    art: (
      <GridSketch
        columns={[{ label: "Name" }, { label: "Team" }]}
        rows={[
          ["Ada", "Data"],
          ["Bo", { text: "QA", mark: ["active", "selected", "changed"] }],
          ["Cy", { text: "Web", mark: ["selected", "changed"] }],
        ]}
        ghosts={[
          { at: [1, 2], rows: [["81"], ["73"]] },
          { at: [3, 1], rows: [["Ops", "95"]] },
        ]}
      />
    ),
  },
  {
    title: "Invalid is marked",
    caption: "Pasted anyway, with its reason.",
    art: (
      <GridSketch
        columns={[{ label: "Name" }, { label: "Score", align: "right" }]}
        rows={[
          ["Ada", "92"],
          ["Bo", { text: "n/a", mark: ["invalid", "changed", "active"] }],
          ["Cy", "88"],
        ]}
      />
    ),
  },
  {
    title: "Read-only stays",
    caption: "Never changed, but copied. If no target can change, the grid says so.",
    art: (
      <GridSketch
        columns={[
          { label: "Name", width: 56 },
          { label: "ID", width: 48 },
          { label: "Team", width: 56 },
        ]}
        rows={[
          [changed("Eve"), { text: "7", mark: "readonly" }, changed("QA")],
          [changed("Fay"), { text: "8", mark: "readonly" }, changed("Web")],
          ["Cy", { text: "9", mark: "readonly" }, "Ops"],
        ]}
      />
    ),
  },
  {
    title: "Cut empties cells",
    caption: "Checkboxes untick. A column that rejects empty shows an error.",
    wide: true,
    art: (
      <BeforeAfter
        before={
          <GridSketch
            columns={[
              { label: "Team", width: 60 },
              { label: "Done", width: 52 },
              { label: "Score", width: 56, align: "right" },
            ]}
            rows={[
              [active("Data"), { checked: true, mark: "selected" }, selected("92")],
              [selected("Ops"), { checked: true, mark: "selected" }, selected("78")],
            ]}
          />
        }
        after={
          <GridSketch
            columns={[
              { label: "Team", width: 60 },
              { label: "Done", width: 52 },
              { label: "Score", width: 56, align: "right" },
            ]}
            rows={[
              [
                { mark: ["active", "selected", "changed"] },
                { checked: false, mark: ["selected", "changed"] },
                { mark: ["invalid", "changed"] },
              ],
              [
                { mark: ["selected", "changed"] },
                { checked: false, mark: ["selected", "changed"] },
                { mark: ["invalid", "changed"] },
              ],
            ]}
          />
        }
      />
    ),
  },
];

export default function SelectionClipboardDocsPage() {
  return (
    <DocsPage
      title="Selection and clipboard"
      lead="Select, then copy, cut and paste. Spreadsheets included."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Then cut a Score: the empty cell is marked as an error, because it needs a number.
        </DemoCaption>
        <DemoTabs
          label="Selection and clipboard"
          title="members.tsx"
          code={selectionDemoCode}
        >
          <SelectionTour />
        </DemoTabs>
      </DocsSection>

      <DocsSection title="Active cell and selection">
        <PictureList columns={2} items={selectionPictures} />
        <p>
          Clicks and arrows move both; extending a range keeps the active cell.{" "}
          <Keys>Ctrl/Cmd + A</Keys> selects every cell, <Keys>Escape</Keys> clears the selection.
          For whole rows with a checkbox, see{" "}
          <Link href="/docs/row-selection">Row selection &amp; totals</Link>.
        </p>
        <Details summary="Ranges after sorting and filtering">
          Ranges are stored by row and column ID, so they survive sorting and moved columns. A
          filtered-out corner returns with its row. All keys:{" "}
          <Link href="/docs/keyboard">Keyboard shortcuts</Link>.
        </Details>
      </DocsSection>

      <DocsSection title="Copy, cut and paste">
        <PictureList items={pastePictures} />
        <p>
          Copy and cut need HTTPS or localhost; elsewhere they may fail. Paste works on plain HTTP
          too.
        </p>
        <Details summary="Exact clipboard rules">
          <DocsTable
            head={["Action", "What happens"]}
            rows={[
              ["Format", "Tab-separated text (TSV), as spreadsheets use."],
              ["Copy", "Takes the selected cells, read-only ones too."],
              [
                "Cut",
                "Empties the cells and unticks checkboxes. A column that rejects empty marks an error.",
              ],
              [
                "Paste",
                <>
                  Starts at the selection&apos;s top-left cell. If the selection is an exact
                  multiple of the block, the block repeats. Data past the last column is left out.
                  Past the last row it is left out too, or{" "}
                  <Link href="/docs/rows#paste-past-the-last-row">adds rows</Link>.
                </>,
              ],
              [
                "Paste checks",
                <>
                  Text is read by the <Link href="/docs/cell-types">type</Link> of each column. An
                  invalid value is pasted anyway, marked with its reason.
                </>,
              ],
              [
                "Delete, Backspace",
                "Empty the selected cells, like a cut without the copy.",
              ],
              [
                "Locked cells",
                "Never changed. If no target cell can change, the grid says so.",
              ],
              ["Undo", "A cut or a paste is one change to the draft and one undo step."],
              ["Errors", "Shown in the grid for three seconds and announced to screen readers."],
              [
                "Permission",
                "Paste needs none. Without HTTPS or localhost, copy and cut try an older browser command, which may fail.",
              ],
            ]}
          />
        </Details>
      </DocsSection>

      <DocsSection title="Read the state in your app">
        <p>
          Pass <code>activeCell</code> and <code>cellSelection</code> to own them, or only the
          callbacks to listen. A new <code>activeCell</code> scrolls into view, without taking
          focus.
        </p>
        <CodeBlock title="members-grid.tsx" code={stateCode} />
        <p>
          More: <Link href="/docs/controlled-state">Controlled state</Link> and{" "}
          <Link href="/docs/fill-undo">Fill &amp; undo</Link>.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
