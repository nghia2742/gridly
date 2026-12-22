/** Outline and solid parts of each icon, on a 16 by 16 canvas. */
const ICONS = {
  menu: { solid: "M7 2.5h2v2H7zM7 7h2v2H7zM7 11.5h2v2H7z" },
  sortNone: { line: "M5 6.5 8 3.5l3 3M5 9.5l3 3 3-3" },
  sortAsc: { line: "M8 13V3.5M4.5 7 8 3.5 11.5 7" },
  sortDesc: { line: "M8 3v9.5M4.5 9 8 12.5 11.5 9" },
  filter: { line: "M2.5 3.5h11L9.5 8.5V13l-3-1.5v-3z" },
  // A drawing pin: the column is pinned.
  pin: { line: "M4 2.5h8M5.5 2.5v6M10.5 2.5v6M3.5 8.5h9M8 8.5v5" },
  moveLeft: { line: "M13 8H3.5M7 4.5 3.5 8 7 11.5" },
  moveRight: { line: "M3 8h9.5M9 4.5 12.5 8 9 11.5" },
  chevronLeft: { line: "M10 3.5 5.5 8l4.5 4.5" },
  chevronRight: { line: "M6 3.5 10.5 8 6 12.5" },
  clear: { line: "m4 4 8 8M12 4l-8 8" },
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
