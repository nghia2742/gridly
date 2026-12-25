import { Grid, GridErrorList, useGridForm, type GridColumnDef } from "@niano/gridly";
import "@niano/gridly-themes/styles.css";
import { useState } from "react";

type Member = { id: string; name: string; role: string; score: number };

const initialMembers: Member[] = [
  { id: "1", name: "Ada Lovelace", role: "Engineer", score: 92 },
  { id: "2", name: "Grace Hopper", role: "Lead", score: 88 },
  { id: "3", name: "Katherine Johnson", role: "Analyst", score: 95 },
  { id: "4", name: "Margaret Hamilton", role: "Engineer", score: 90 },
  { id: "5", name: "Linus Torvalds", role: "Maintainer", score: 85 },
  { id: "6", name: "Barbara Liskov", role: "Researcher", score: 97 },
];

const columns: GridColumnDef<Member>[] = [
  {
    id: "name",
    header: "Name",
    editable: true,
    filterable: true,
    validate: (value) => (String(value).trim() === "" ? "Name is required" : null),
  },
  { id: "role", header: "Role", editable: true, filterable: true },
  {
    id: "score",
    header: "Score",
    editable: true,
    editor: "number",
    validate: (value) => {
      const score = Number(value);
      return score >= 0 && score <= 100 ? null : "Score must be between 0 and 100";
    },
  },
];

export function App() {
  const [saved, setSaved] = useState<Member[] | null>(null);

  const form = useGridForm<Member>({
    initialData: initialMembers,
    columns,
    getRowId: (row) => row.id,
    onSubmit: ({ changedRows }) => {
      // Send changedRows to your API here.
      setSaved(changedRows);
    },
  });

  return (
    <main
      style={{ maxWidth: 760, margin: "2rem auto", padding: "0 1rem", fontFamily: "system-ui" }}
    >
      <h1>Gridly example</h1>
      <p>
        Edit a cell (F2 or double-click), paste a block from a spreadsheet, drag the fill handle,
        undo with Ctrl/Cmd+Z. Edits stay a draft until you save.
      </p>
      <Grid<Member> {...form.gridProps} />
      <p>
        <button onClick={() => form.submit()} disabled={form.isSubmitting || !form.isDirty}>
          Save changes
        </button>{" "}
        <button onClick={() => form.reset()} disabled={!form.isDirty}>
          Discard
        </button>
      </p>
      <GridErrorList form={form} />
      {saved && <pre>Saved rows: {JSON.stringify(saved, null, 2)}</pre>}
    </main>
  );
}
