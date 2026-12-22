/** Outline and solid parts of each icon, on a 16 by 16 canvas. */
const ICONS = {
  menu: { solid: "M7 2.5h2v2H7zM7 7h2v2H7zM7 11.5h2v2H7z" },
  sortNone: { line: "M5 6.5 8 3.5l3 3M5 9.5l3 3 3-3" },
  sortAsc: { line: "M8 13V3.5M4.5 7 8 3.5 11.5 7" },
  sortDesc: { line: "M8 3v9.5M4.5 9 8 12.5 11.5 9" },
  filter: { line: "M2.5 3.5h11L9.5 8.5V13l-3-1.5v-3z" },
  // A small table with the pinned column filled in.
  pinLeft: { line: "M2.5 3h11v10h-11z", solid: "M2.5 3h4v10h-4z" },
  pinRight: { line: "M2.5 3h11v10h-11z", solid: "M9.5 3h4v10h-4z" },
  unpin: { line: "M2.5 3h11v10h-11zM6.5 3v10M9.5 3v10" },
  // A drawing pin: the column is pinned.
  pin: { line: "M4 2.5h8M5.5 2.5v6M10.5 2.5v6M3.5 8.5h9M8 8.5v5" },
  moveLeft: { line: "M13 8H3.5M7 4.5 3.5 8 7 11.5" },
  moveRight: { line: "M3 8h9.5M9 4.5 12.5 8 9 11.5" },
  reset: { line: "M2.5 3v10M13.5 3v10M5 8h6M6.5 6 4.5 8l2 2M9.5 6l2 2-2 2" },
  // An eye with a slash.
  hide: { line: "M1.5 8s2.5-4.5 6.5-4.5S14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8zM3 13 13 3" },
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
