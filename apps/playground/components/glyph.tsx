import { cn } from "@/lib/utils";

/**
 * The site's large icons are small grids with some of their cells filled in.
 * `#` is a filled cell, `@` a cell in the accent color, `.` an empty one.
 */
const GLYPHS = {
  // Brand
  gridly: [".####", "#....", "#..@@", "#...#", ".####"],
  // Features
  edit: [".#.#.", "..#..", "..@..", "..#..", ".#.#."],
  check: ["....@", "...@.", "@.@..", ".@...", "....."],
  select: [".....", ".@##.", ".###.", ".###.", "....."],
  clipboard: ["###..", "#.#..", "##@@@", "..@.@", "..@@@"],
  fill: ["###..", "###..", "@@@..", "@@@..", "....@"],
  undo: [".@...", "@@##.", ".@..#", "....#", ".###."],
  sort: ["#....", "##...", "###..", "####.", "@@@@@"],
  menu: ["..#..", ".....", "..@..", ".....", "..#.."],
  resize: ["##@..", "##@@.", "##@@@", "##@@.", "##@.."],
  move: ["#.#.#", "#@#@#", "@@@@@", "#@#@#", "#.#.#"],
  download: ["..@..", "..@..", ".@@@.", "#.@.#", "#####"],
  rows: [".....", "#####", "@@@@@", "#####", "....."],
  custom: ["##.@.", "##@@@", "...@.", "##.##", "##.##"],
  state: [".###.", "#...#", "#.@.#", "#...#", ".###."],
  theme: ["####@", "###@@", "##@@@", "#@@@@", "@@@@@"],
  sliders: ["#@###", ".....", "###@#", ".....", "#@###"],
  form: ["@.###", ".....", "@.###", ".....", "@.###"],
  send: ["....@", "..@@.", "@@@@.", "..@@.", "....@"],
} satisfies Record<string, string[]>;

export type GlyphName = keyof typeof GLYPHS;

const CELL = 3;

/**
 * Decorative icon; the text next to it carries the meaning. `scale` keeps the
 * cells on whole pixels. Accent cells follow `--glyph-accent`. Too coarse below
 * about 28 px; use `LineIcon` there.
 */
export function Glyph({
  name,
  scale = 1,
  className,
}: {
  name: GlyphName;
  scale?: number;
  className?: string;
}) {
  const rows: string[] = GLYPHS[name];
  const step = CELL + 1;
  const size = rows.length * step - 1;
  return (
    <svg
      aria-hidden="true"
      data-glyph={name}
      viewBox={`0 0 ${size} ${size}`}
      width={size * scale}
      height={size * scale}
      className={cn("shrink-0", className)}
      shapeRendering="crispEdges"
    >
      {rows.flatMap((row, y) =>
        Array.from(row, (cell, x) => (
          <rect
            key={`${x}-${y}`}
            x={x * step}
            y={y * step}
            width={CELL}
            height={CELL}
            fill={cell === "@" ? "var(--glyph-accent, var(--primary))" : "currentColor"}
            opacity={cell === "." ? 0.14 : undefined}
          />
        )),
      )}
    </svg>
  );
}
