import type { CellAddress, GridCellSelectionState, GridColumnDef } from "@niano/gridly";
import { LineIcon } from "@/components/line-icon";

/** The small table of the live checklists. */
export type Member = { id: string; name: string; team: string; score: number };

export const members: Member[] = [
  { id: "m1", name: "Maya Chen", team: "Design systems", score: 92 },
  { id: "m2", name: "Jon Bell", team: "Platform", score: 78 },
  { id: "m3", name: "Priya Shah", team: "Data", score: 88 },
  { id: "m4", name: "Luca Rossi", team: "Platform", score: 64 },
  { id: "m5", name: "Noor Haddad", team: "Product", score: 81 },
  { id: "m6", name: "Sam Okafor", team: "Design systems", score: 73 },
  { id: "m7", name: "Elena Voss", team: "Data", score: 95 },
  { id: "m8", name: "Theo Martin", team: "Product", score: 69 },
];

export const memberColumns: GridColumnDef<Member>[] = [
  {
    id: "name",
    header: "Name",
    icon: <LineIcon name="person" />,
    width: 150,
    editable: true,
    filterable: true,
  },
  {
    id: "team",
    header: "Team",
    icon: <LineIcon name="team" />,
    width: 150,
    editable: true,
    filterable: true,
  },
  {
    id: "score",
    header: "Score",
    icon: <LineIcon name="score" />,
    width: 120,
    editable: true,
    editor: "number",
    cell: ({ value }) => <span className="block text-right tabular-nums">{String(value ?? "")}</span>,
  },
];

export const getMemberId = (row: Member) => row.id;

/** One cell, active and selected. */
export function startAt(rowId: string, columnId: string) {
  const cell: CellAddress = { rowId, columnId };
  const selection: GridCellSelectionState = [
    { anchorRowId: rowId, anchorColumnId: columnId, focusRowId: rowId, focusColumnId: columnId },
  ];
  return { cell, selection };
}
