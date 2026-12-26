import { cn } from "@/lib/utils";

/** Strokes on a 16 by 16 canvas, drawn like the icons in the grid's own column menu. */
const PATHS = {
  // Actions
  download: "M8 2.5v7.5M4.8 7 8 10.2 11.2 7M2.5 13.5h11",
  upload: "M8 10.2V2.7M4.8 5.9 8 2.7l3.2 3.2M2.5 13.5h11",
  theme: "M8 2.5a5.5 5.5 0 1 0 0 11zM8 2.5a5.5 5.5 0 0 1 0 11M8 5.5h4.8M8 8h5.5M8 10.5h4.8",
  undo: "M5.5 3 2.5 6l3 3M2.5 6h7a4 4 0 0 1 0 8H6",
  restart: "M13 8a5 5 0 1 1-1.5-3.55M13 2.5v3h-3",
  play: "M5 3.2v9.6L12.5 8z",
  // Guides
  book: "M8 4.2C6.5 3 4.5 2.8 2.5 3v9.5c2-.2 4 0 5.5 1.2 1.5-1.2 3.5-1.4 5.5-1.2V3c-2-.2-4 0-5.5 1.2zM8 4.2v9.5",
  edit: "M10.5 2.8 13.2 5.5 5.7 13H3v-2.7zM9 4.3 11.7 7",
  select: "M2.5 2.5h11v11h-11zM2.5 6.2h11M6.2 2.5v11",
  sort: "M4.5 3v10M2 10.5 4.5 13 7 10.5M9 4h5M9 8h3.5M9 12h2",
  custom: "M2.5 2.5h4.5v4.5H2.5zM9 9h4.5v4.5H9zM2.5 9H7v4.5H2.5zM11.2 2.3v5M8.7 4.8h5",
  state:
    "M2 5h6.5M12 5h2M2 11h2M7.5 11H14M10.2 3.3a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4zM5.8 9.3a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4z",
  fill: "M2.5 2.5h7v7h-7zM12 12h1.5v1.5H12zM12.7 5v4.2M5 12.7h4.2",
  rows: "M2.5 2.5h11v11h-11zM2.5 6.2h11M2.5 9.8h11",
  columns: "M2.5 2.5h11v11h-11zM6.2 2.5v11M9.8 2.5v11",
  keyboard: "M1.8 4h12.4v8H1.8zM4.3 6.7h.1M7 6.7h.1M9.7 6.7h.1M12 6.7h.1M5.2 9.5h5.6",
  search: "M7 2.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM10.3 10.3l3.2 3.2",
  chevron: "M4 6.2 8 10.2l4-4",
  form: "M3 2.5h10v11H3zM5.2 5.5l.9.9 1.6-1.7M9 5.8h2.2M5.2 9.5l.9.9 1.6-1.7M9 9.8h2.2",
  send: "M2.5 7.8 13.5 2.5 9.5 13.5 7.5 9zM7.5 9l6-6.5",
  check: "M8 2.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zM8 5v3.2M8 10.6h.1",
  sliders: "M3 4h10M3 8h10M3 12h10M5.5 2.8v2.4M10.5 6.8v2.4M7 10.8v2.4",
  code: "M5.5 4.5 2 8l3.5 3.5M10.5 4.5 14 8l-3.5 3.5",
  external: "M9.5 2.5h4v4M13.5 2.5 7.5 8.5M11.5 9.5v4h-9v-9h4",
  star: "M8 2.2 9.8 5.9l4 .6-2.9 2.8.7 4L8 11.4l-3.6 1.9.7-4-2.9-2.8 4-.6z",
  checkbox: "M2.5 2.5h11v11h-11zM5.2 8.2l2 1.9 3.6-4",
  steps: "M2.5 13.5V10h3.7V6.3h3.7V2.5h3.6",
  types: "M2 12.5 5 3.5l3 9M3 9.5h4M10 4h4M10 8h4M10 12h4",
  plus: "M8 3v10M3 8h10",
  language:
    "M2 3.5h7M5.5 2v1.5M7.8 3.5C7 6.5 5 8.7 2.3 10M3.7 5.8c1 1.8 2.4 3 4 3.8M7.5 14l3-7.5 3 7.5M8.5 11.5h4",
  // Column types
  person:
    "M8 2.5a2.7 2.7 0 1 0 0 5.4 2.7 2.7 0 0 0 0-5.4zM3 13.5c.3-2.5 2.3-3.7 5-3.7s4.7 1.2 5 3.7",
  mail: "M2 3.5h12v9H2zM2.3 4.2 8 8.7l5.7-4.5",
  role: "M2 5h12v8H2zM5.5 5V2.8h5V5M2 8.7h12",
  team: "M6 2.5h4v3.5H6zM2 10h4v3.5H2zM10 10h4v3.5h-4zM8 6v2M4 10V8h8v2",
  place:
    "M8 14c3-3.2 4.5-5.4 4.5-7.3a4.5 4.5 0 1 0-9 0C3.5 8.6 5 10.8 8 14zM8 5.2a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z",
  status: "M8 2.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zM5.5 8.2l1.8 1.7 3.2-3.6",
  score: "M3 13V9M8 13V3M13 13V6",
  money:
    "M8 1.8v12.4M11.2 4.7C10.6 3.8 9.5 3.4 8 3.4c-1.9 0-3.2.8-3.2 2.2 0 3.2 6.6 1.5 6.6 4.7 0 1.5-1.4 2.3-3.4 2.3-1.7 0-2.9-.5-3.5-1.5",
  date: "M2.5 3.5h11v10h-11zM2.5 6.8h11M5.5 2v2.8M10.5 2v2.8",
  home: "M2 7.7 8 2.5l6 5.2M3.8 6.5v7h8.4v-7M6.7 13.5v-3.8h2.6v3.8",
  phone: "M4.5 1.8h7v12.4h-7zM7 11.9h2",
  notes: "M3 2.5h10v11H3zM5.5 5.7h5M5.5 8h5M5.5 10.3h2.5",
  // Row status
  active: "M3.5 8.3 6.7 11.5 12.5 4.8",
  pending: "M8 2.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zM8 5v3.2l2 1.3",
  paused: "M5.5 4v8M10.5 4v8",
} satisfies Record<string, string>;

export type LineIconName = keyof typeof PATHS;

/** Decorative icon for small places; the text next to it carries the meaning. */
export function LineIcon({ name, className }: { name: LineIconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("size-4 shrink-0", className)}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

/** The GitHub mark, filled because it is a logo rather than a line icon. Decorative, like `LineIcon`. */
export function GitHubMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      fill="currentColor"
      className={cn("size-4 shrink-0", className)}
    >
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}
