import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoTabs } from "@/components/docs/demo-tabs";
import { DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";
import { GoodToKnow, HowToUse, Options, TopDemo } from "@/components/docs/frame";
import { GridSketch, type GridSketchProps, type SketchCell } from "@/components/docs/grid-sketch";
import { BeforeAfter, PictureList } from "@/components/docs/picture-list";
import { SelectionTour } from "@/components/docs/selection-tour";
import { pasteExcelCode, selectionDemoCode } from "@/components/demos/demo-code";
import { PasteExcelDemo } from "@/components/demos/paste-excel-demo";
import { Keys } from "@/components/keys";

export const metadata: Metadata = {
  title: "Copy, paste and selection",
  description:
    "Select cells in Gridly, and copy, cut and paste to and from a spreadsheet.",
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
      title="Copy, paste and selection"
      lead="Select cells, then copy, cut and paste, to and from a spreadsheet."
    >
      <TopDemo hint="Drag a range and copy it. Cut a Score: the empty cell is an error, because it needs a number.">
        <DemoTabs label="Selection and clipboard" title="members.tsx" code={selectionDemoCode}>
          <SelectionTour />
        </DemoTabs>
      </TopDemo>

      <HowToUse
        steps={[
          { text: "Selecting and copying need no code." },
          {
            text: (
              <>
                Make columns <code>editable</code> to allow cut and paste.
              </>
            ),
          },
        ]}
      />

      <DocsSection title="Active cell and selection">
        <p>
          The ring is the active cell. The tint is what copy, cut, paste and fill use.{" "}
          <Keys>Ctrl/Cmd + A</Keys> selects all, <Keys>Escape</Keys> clears it.
        </p>
        <PictureList columns={2} items={selectionPictures} />
      </DocsSection>

      <DocsSection title="Copy, cut and paste">
        <p>Text goes in and out as spreadsheets write it.</p>
        <PictureList items={pastePictures} />
      </DocsSection>

      <DocsSection title="Paste from Excel">
        <p>
          Merged cells fill every row, the header row is left out, and <code>vi-VN</code> numbers
          and dates read as written. A value that cannot be read stays, with its reason.
        </p>
        <PasteExcelDemo />
        <CodeBlock title="orders.tsx" code={pasteExcelCode} />
        <DocsTable
          head={["In the sheet", "In the grid"]}
          rows={[
            ["A merged cell", <>Every row gets the value. <code>pasteMerged=&quot;first&quot;</code> keeps one.</>],
            ["A header row", "Left out, when it names the columns."],
            [<code key="n">1.234,56</code>, <>Read with <code>format</code> and <code>locale</code>.</>],
            [<code key="n">0901234567</code>, <>A number column drops the 0. Use the <Link href="/docs/cell-types">phone</Link> type for phone numbers.</>],
            ["Spaces around a text", <>Dropped. <code>trim: false</code> keeps them.</>],
          ]}
        />
        <p>
          A paste that left errors, or lost rows, columns or read-only cells, shows a bar above the
          rows. It says how many cells went in, and offers <strong>Next error</strong> and{" "}
          <strong>Undo paste</strong>. A clean paste shows nothing.
        </p>
      </DocsSection>

      <DocsSection title="Read the state in your app">
        <p>
          Pass <code>activeCell</code> and <code>cellSelection</code> to own them, or only the
          callbacks to listen.
        </p>
        <CodeBlock title="members-grid.tsx" code={stateCode} />
      </DocsSection>

      <Options
        rows={[
          [
            <code key="n">activeCell, defaultActiveCell</code>,
            "The active cell. A new value scrolls into view, without taking focus.",
            "None",
          ],
          [<code key="n">cellSelection, defaultCellSelection</code>, "The selected ranges.", "[]"],
          [
            <code key="n">onActiveCellChange, onCellSelectionChange</code>,
            <>
              Get the next value. <Link href="/docs/controlled-state">Controlled state</Link>
            </>,
            "None",
          ],
        ]}
      />

      <GoodToKnow
        items={[
          {
            question: "Do copy and cut work on plain HTTP?",
            answer:
              "They need HTTPS or localhost; elsewhere they try an older browser command, which may fail. Paste works on any page and needs no permission.",
          },
          {
            question: "What are the exact clipboard rules?",
            answer: (
              <DocsTable
                head={["Action", "What happens"]}
                rows={[
                  ["Format", "Tab-separated text (TSV)."],
                  ["Copy", "Takes the selected cells, read-only ones too."],
                  [
                    "Cut",
                    "Empties the cells and unticks checkboxes. A column that rejects empty marks an error.",
                  ],
                  [
                    "Paste",
                    <>
                      Starts at the selection&apos;s top-left cell. If the selection is an exact
                      multiple of the block, the block repeats. Data past the last column is left
                      out. Past the last row it is left out too, or{" "}
                      <Link href="/docs/rows#paste-past-the-last-row">adds rows</Link>.
                    </>,
                  ],
                  [
                    "Paste checks",
                    <>
                      Text is read by the <Link href="/docs/cell-types">type</Link> of each column.
                      An invalid value is pasted anyway, with its reason.
                    </>,
                  ],
                  ["Delete, Backspace", "Empty the selected cells."],
                  ["Locked cells", "Never changed. If no target can change, the grid says so."],
                  ["Undo", "A cut or a paste is one undo step."],
                  ["Messages", "Read by screen readers. Shown for three seconds; a blocked paste stays until the next key or press."],
                ]}
              />
            ),
          },
          {
            question: "What happens to a range after sorting or filtering?",
            answer: (
              <>
                Ranges are stored by row and column ID, so they survive sorting and moved columns. A
                filtered-out corner returns with its row. All keys:{" "}
                <Link href="/docs/keyboard">Keyboard shortcuts</Link>.
              </>
            ),
          },
          {
            question: "How do I select whole rows?",
            answer: (
              <>
                Use checkboxes: <Link href="/docs/row-selection">Select rows</Link>.
              </>
            ),
          },
        ]}
      />
    </DocsPage>
  );
}
