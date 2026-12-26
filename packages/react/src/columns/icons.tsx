/** Outline and solid parts of each icon, on a 16 by 16 canvas. */
const ICONS = {
  menu: { solid: "M7 2.5h2v2H7zM7 7h2v2H7zM7 11.5h2v2H7z" },
  sortNone: { line: "M5 6.5 8 3.5l3 3M5 9.5l3 3 3-3" },
  sortAsc: { line: "M8 13V3.5M4.5 7 8 3.5 11.5 7" },
  sortDesc: { line: "M8 3v9.5M4.5 9 8 12.5 11.5 9" },
  filter: { line: "M2.5 3.5h11L9.5 8.5V13l-3-1.5v-3z" },
  // A drawing pin: the column is pinned.
  pin: { line: "M4 2.5h8M5.5 2.5v6M10.5 2.5v6M3.5 8.5h9M8 8.5v5" },
  // An arrow against a bar: the column goes to that side of the grid.
  pinLeft: { line: "M2.8 3v10M13.5 8H6M9 5 6 8l3 3" },
  pinRight: { line: "M13.2 3v10M2.5 8H10M7 5l3 3-3 3" },
  move: { line: "M2 8h12M4.8 5.2 2 8l2.8 2.8M11.2 5.2 14 8l-2.8 2.8" },
  moveLeft: { line: "M13 8H3.5M7 4.5 3.5 8 7 11.5" },
  moveRight: { line: "M3 8h9.5M9 4.5 12.5 8 9 11.5" },
  chevronLeft: { line: "M10 3.5 5.5 8l4.5 4.5" },
  chevronRight: { line: "M6 3.5 10.5 8 6 12.5" },
  width: { line: "M2.5 3v10M13.5 3v10M5 8h6M6.8 6l-2 2 2 2M9.2 6l2 2-2 2" },
  minus: { line: "M4 8h8" },
  plus: { line: "M4 8h8M8 4v8" },
  reset: { line: "M5.5 3 2.5 6l3 3M2.5 6h7a4 4 0 0 1 0 8H6" },
  search: { line: "M7 2.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM10.3 10.3l3.2 3.2" },
  columns: { line: "M2.5 3h11v10h-11zM6.2 3v10M9.8 3v10" },
  eye: {
    line: "M2 8c.7-1.8 2.7-4.2 6-4.2s5.3 2.4 6 4.2c-.7 1.8-2.7 4.2-6 4.2S2.7 9.8 2 8zM8 6.3a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4z",
  },
  eyeOff: {
    line: "m2.5 2.5 11 11M6.3 4a7 7 0 0 1 1.7-.2c3.3 0 5.3 2.4 6 4.2a7.6 7.6 0 0 1-1.7 2.5M4.2 5.3A7.6 7.6 0 0 0 2 8c.7 1.8 2.7 4.2 6 4.2 1 0 1.9-.2 2.7-.6",
  },
  check: { line: "M3.5 8.3 6.7 11.5 12.5 4.8" },
  // Two columns of a sort, one after the other.
  sortMulti: { line: "M4.5 12.5v-9M2 6l2.5-2.5L7 6M9.5 4.5H14M9.5 8h3.2M9.5 11.5H11" },
  checkboxOff: { line: "M3 3h10v10H3z" },
  checkboxOn: { line: "M3 3h10v10H3zM5.4 8.2l1.9 1.9 3.4-4" },
  matchCase: {
    line: "M1.8 12 5 4l3.2 8M2.9 9.4h4.2M14 7.6V12M14 9.8a2.1 2.1 0 1 1-4.2 0 2.1 2.1 0 0 1 4.2 0z",
  },
  wholeCell: { line: "M2 4.5h12v7H2zM5 8h6" },
  chevronUp: { line: "M3.5 10 8 5.5l4.5 4.5" },
  chevronDown: { line: "M3.5 6 8 10.5 12.5 6" },
  clear: { line: "m4 4 8 8M12 4l-8 8" },
  undo: { line: "M5.5 3 2.5 6l3 3M2.5 6h7a4 4 0 0 1 0 8H6" },
  redo: { line: "M10.5 3l3 3-3 3M13.5 6h-7a4 4 0 0 0 0 8H10" },
  download: { line: "M8 2.5v7.5M4.8 7 8 10.2 11.2 7M2.5 13.5h11" },
  more: { solid: "M2.5 7h2v2h-2zM7 7h2v2H7zM11.5 7h2v2h-2z" },
  external: { line: "M9.5 2.5h4v4M13.5 2.5 7.5 8.5M11.5 9.5v4h-9v-9h4" },
  copy: { line: "M5.5 5.5h8v8h-8zM10.5 5.5v-3h-8v8h3" },
  cut: {
    line: "M4.5 9.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM11.5 9.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM5.7 9.9 11 2.5M10.3 9.9 5 2.5",
  },
  paste: { line: "M5.5 3.5h-2v10h9v-10h-2M5.5 2.3h5v2.5h-5z" },
  copyHeaders: { line: "M2.5 2.5h11v11h-11zM2.5 6h11M5 4.3h3" },
  clearCells: { line: "M6 3.5h7.5v9H6L2 8zM8 6.3l3 3.4M11 6.3 8 9.7" },
  insertAbove: { line: "M2.5 9.5h11v4h-11zM8 2v5M5.5 4.5h5" },
  insertBelow: { line: "M2.5 2.5h11v4h-11zM8 9v5M5.5 11.5h5" },
  duplicate: { line: "M2.5 2.5h11v4h-11zM2.5 9.5h11v4h-11zM6 11.5h4" },
  trash: { line: "M2.5 4.5h11M6 4.5v-2h4v2M4 4.5l.6 9h6.8l.6-9M6.7 7v4M9.3 7v4" },
} satisfies Record<string, { line?: string; solid?: string }>;

export type IconName = keyof typeof ICONS;

/** Decorative; the control around it carries the name. */
export function Icon({ name }: { name: IconName }) {
  const { line, solid }: { line?: string; solid?: string } = ICONS[name];
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" style={{ flex: "none" }}>
      {line ? (
        <path
          d={line}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : null}
      {solid ? <path d={solid} fill="currentColor" /> : null}
    </svg>
  );
}
