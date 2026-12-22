import { useId, type CSSProperties, type ReactNode } from "react";

/**
 * A small static drawing of a Gridly table for the docs. It is decoration: the
 * title and caption beside it have to carry the meaning. Cells are addressed as
 * `[row, column]` from 0; rows and columns past the table are allowed, so an
 * overlay can point outside of it.
 */

export type SketchMark =
  /** The focused cell: a 2px accent ring. */
  | "active"
  | "selected"
  /** Where a fill or paste lands: light tint and a dashed accent outline. */
  | "target"
  /** The corner triangle of a changed cell. */
  | "changed"
  | "invalid"
  | "readonly"
  /** A cell of a column that is not mounted. */
  | "unmounted"
  /** An open editor: a ring and a caret. */
  | "editing"
  /** Text an input method is still composing, underlined. */
  | "composing"
  /** A cell being checked: muted italic text. */
  | "pending";

export type SketchCell =
  | string
  | {
      text?: string;
      /** A checkbox instead of text. */
      checked?: boolean;
      mark?: SketchMark | SketchMark[];
      /** Order in the fill animation, from 0. */
      step?: number;
    };

export interface SketchColumn {
  label: string;
  /** Width in pixels of the drawing. */
  width?: number;
  align?: "right";
  /** Pinned on the left: a pin in the header and a shadow at its edge. */
  pinned?: boolean;
  /** Drawn as a thin slit where the column was. */
  hidden?: boolean;
  /** Being dragged. */
  faded?: boolean;
  /** The dots that open the column menu. */
  dots?: boolean;
  /** The sort mark after the label. Not for a right-aligned column. */
  sort?: "none" | "asc" | "desc";
  /** The mark of a filtered column, after the label and the sort mark. */
  filtered?: boolean;
}

/** `[row, column]`, then where inside the cell from 0 to 1; the middle by default. Row -1 is the header. */
export type SketchPoint = [row: number, column: number, x?: number, y?: number];

export interface GridSketchProps {
  columns: SketchColumn[];
  rows: SketchCell[][];
  /** The fill handle in the bottom-right corner of this cell. */
  handle?: [row: number, column: number];
  pointer?: SketchPoint;
  touch?: SketchPoint;
  /** Points above row -1 or past the last row draw it outside the table. `both`: two heads. */
  arrow?: { from: SketchPoint; to: SketchPoint; both?: boolean };
  /** Data that falls outside the table, drawn dashed and struck through from `at`. */
  ghosts?: Array<{ at: [row: number, column: number]; rows: string[][] }>;
  /** A double arrow on the right edge of this column's header. */
  resize?: number;
  /** A line at the left edge of this column, where a dragged column lands. */
  dropAt?: number;
  /** An open menu under this column's header. */
  menu?: { column: number; items: Array<string | { label: string; checked: boolean }> };
  /** The part of a wide table that is in view: first and last column. */
  view?: [from: number, to: number];
  /** An error under the table, one string for each line. */
  error?: string[];
  /** One row across the table, such as "No matching rows". */
  empty?: string;
  /**
   * A drawing of the page's own over the table, such as an open editor. `width`
   * and `height` are how far it reaches from the table's top-left corner.
   */
  overlay?: { width?: number; height?: number; draw: (cell: SketchCellBox) => ReactNode };
}

export type SketchCellBox = (
  row: number,
  column: number,
) => { x: number; y: number; width: number; height: number };

const HEAD = 26;
const ROW = 26;
const WIDTH = 64;
const SLIT = 8;
const GHOST_WIDTH = 52;
const PAD = 3;

// The icons of the real header, on a 16 by 16 canvas.
const SORT = {
  none: "M5 6.5 8 3.5l3 3M5 9.5l3 3 3-3",
  asc: "M8 13V3.5M4.5 7 8 3.5 11.5 7",
  desc: "M8 3v9.5M4.5 9 8 12.5 11.5 9",
};
const FILTER = "M2.5 3.5h11L9.5 8.5V13l-3-1.5v-3z";
/** About the width of a header label; the server cannot measure text. An "m" is wide. */
const labelWidth = (label: string) => label.length * 7.2 + (label.match(/m/gi)?.length ?? 0) * 5;

const mix = (color: string, amount: number) =>
  `color-mix(in oklab, ${color} ${amount}%, var(--card))`;

const ACCENT = "var(--primary)";
const ERROR = "var(--gridly-color-error)";

const BACKGROUND: Partial<Record<SketchMark, string>> = {
  active: mix(ACCENT, 6),
  selected: mix(ACCENT, 22),
  target: mix(ACCENT, 11),
  invalid: mix(ERROR, 12),
};

/** The background of a cell with several marks: the last of these wins. */
const PRIORITY: SketchMark[] = ["active", "target", "selected", "invalid"];

function wave(x: number, y: number, width: number) {
  const count = Math.floor((width - 8) / 6);
  return `M${x + 4} ${y}q1.5 -3 3 0t3 0${"t3 0t3 0".repeat(Math.max(0, count - 1))}`;
}

export function GridSketch({
  columns,
  rows,
  handle,
  pointer,
  touch,
  arrow,
  ghosts = [],
  resize,
  dropAt,
  menu,
  view,
  error,
  empty,
  overlay,
}: GridSketchProps) {
  const id = useId();
  const widths = columns.map(({ hidden, width = WIDTH }) => (hidden ? SLIT : width));
  const tableWidth = widths.reduce((sum, width) => sum + width, 0);
  const tableHeight = HEAD + (rows.length + (empty ? 1 : 0)) * ROW;

  const left = (column: number) =>
    column <= columns.length
      ? widths.slice(0, column).reduce((sum, width) => sum + width, 0)
      : tableWidth + (column - columns.length) * GHOST_WIDTH;
  const widthOf = (column: number) => widths[column] ?? GHOST_WIDTH;
  const top = (row: number) => (row < 0 ? 0 : HEAD + row * ROW);
  const at = ([row, column, x = 0.5, y = 0.5]: SketchPoint): [number, number] => [
    left(column) + x * widthOf(column),
    top(row) + y * (row < 0 ? HEAD : ROW),
  ];

  // The drawing grows to hold whatever reaches past the table.
  let right = tableWidth;
  let bottom = tableHeight;
  let above = 0;
  const reach = (x: number, y: number) => {
    right = Math.max(right, x);
    bottom = Math.max(bottom, y);
  };
  for (const {
    at: [row, column],
    rows: cells,
  } of ghosts) {
    reach(left(column + cells[0]!.length), top(row + cells.length));
  }
  if (pointer) {
    const [x, y] = at(pointer);
    reach(x + 13, y + 18);
  }
  if (touch) {
    const [x, y] = at(touch);
    reach(x + 12, y + 12);
  }
  if (handle) reach(left(handle[1] + 1) + 5, top(handle[0] + 1) + 5);

  const menuWidth = 112;
  const menuLeft = menu ? Math.max(0, left(menu.column + 1) - menuWidth) : 0;
  const menuHeight = menu ? menu.items.length * 22 + 8 : 0;
  if (menu) reach(menuLeft + menuWidth + 2, HEAD + menuHeight + 4);
  if (resize !== undefined) reach(left(resize + 1) + 9, HEAD);
  if (arrow) {
    for (const point of [arrow.from, arrow.to]) {
      const [x, y] = at(point);
      reach(x, y + 6);
      above = Math.max(above, 6 - y);
    }
  }
  if (view) {
    above = Math.max(above, 3);
    reach(0, tableHeight + 4);
  }

  reach(overlay?.width ?? 0, overlay?.height ?? 0);

  const cellBox: SketchCellBox = (row, column) => ({
    x: left(column),
    y: top(row),
    width: widthOf(column),
    height: row < 0 ? HEAD : ROW,
  });

  const errorTop = bottom + 6;
  const errorWidth = 168;
  const errorHeight = (error?.length ?? 0) * 18 + 8;
  if (error) {
    bottom = errorTop + errorHeight;
    right = Math.max(right, errorWidth);
  }

  const width = right + PAD * 2;
  const height = bottom + above + PAD * 2;
  const lastPinned = columns.reduce((last, column, index) => (column.pinned ? index : last), -1);

  const text = (value: string, column: number, y: number, style?: CSSProperties) => {
    const end = columns[column]?.align === "right";
    return (
      <text
        x={end ? left(column) + widthOf(column) - 9 : left(column) + 8}
        y={y}
        textAnchor={end ? "end" : "start"}
        dominantBaseline="central"
        style={{ fill: "var(--foreground)", ...style }}
      >
        {value}
      </text>
    );
  };

  return (
    <svg
      aria-hidden="true"
      data-grid-sketch=""
      width={width}
      height={height}
      viewBox={`${-PAD} ${-PAD - above} ${width} ${height}`}
      className="h-auto max-w-full shrink-0 text-[13px] tabular-nums"
    >
      <defs>
        <pattern id={`${id}hatch`} width="6" height="6" patternUnits="userSpaceOnUse">
          <path d="M-1 7 7 -1" style={{ stroke: "var(--border)" }} strokeWidth="1.5" />
        </pattern>
        <linearGradient id={`${id}shadow`}>
          <stop offset="0" style={{ stopColor: "var(--gridly-color-pin-shadow)" }} />
          <stop offset="1" style={{ stopColor: "transparent" }} />
        </linearGradient>
      </defs>

      <rect width={tableWidth} height={tableHeight} style={{ fill: "var(--card)" }} />
      <rect width={tableWidth} height={HEAD} style={{ fill: mix("var(--foreground)", 7) }} />

      {columns.map((column, index) => {
        const x = left(index);
        if (column.hidden) {
          return (
            <path
              key={index}
              d={`M${x + 2.5} 0V${tableHeight}M${x + 5.5} 0V${tableHeight}`}
              strokeWidth="1.5"
              style={{ stroke: ACCENT }}
            />
          );
        }
        return (
          <g key={index} opacity={column.faded ? 0.4 : undefined}>
            {column.pinned ? (
              // A drawing pin before the label.
              <path
                d={`M${x + 7} 8h7M${x + 8.5} 8v5M${x + 12.5} 8v5M${x + 7} 13h7M${x + 10.5} 13v5`}
                fill="none"
                strokeWidth="1.3"
                style={{ stroke: ACCENT }}
              />
            ) : null}
            <text
              x={
                column.align === "right"
                  ? x + widths[index]! - (column.dots ? 18 : 9)
                  : x + (column.pinned ? 19 : 8)
              }
              y={HEAD / 2}
              textAnchor={column.align === "right" ? "end" : "start"}
              dominantBaseline="central"
              fontWeight="600"
              style={{ fill: "var(--foreground)" }}
            >
              {column.label}
            </text>
            {[column.sort ? SORT[column.sort] : null, column.filtered ? FILTER : null]
              .filter((path) => path !== null)
              .map((path, icon) => (
                <path
                  key={path}
                  d={path}
                  transform={`translate(${x + (column.pinned ? 19 : 8) + labelWidth(column.label) + 6 + icon * 14} ${HEAD / 2 - 6.5}) scale(0.8)`}
                  fill="none"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={path === SORT.none ? 0.45 : undefined}
                  style={{ stroke: path === FILTER ? ACCENT : "var(--foreground)" }}
                />
              ))}
            {column.dots
              ? [8, 13, 18].map((y) => (
                  <circle
                    key={y}
                    cx={x + widths[index]! - 9}
                    cy={y}
                    r="1.5"
                    style={{ fill: menu?.column === index ? ACCENT : "var(--muted-foreground)" }}
                  />
                ))
              : null}
          </g>
        );
      })}

      {rows.map((cells, row) =>
        cells.map((cell, column) => {
          if (columns[column]?.hidden) return null;
          const {
            text: value = "",
            checked,
            mark = [],
            step,
          } = typeof cell === "string" ? { text: cell } : cell;
          const marks = ([] as SketchMark[]).concat(mark);
          const has = (name: SketchMark) => marks.includes(name);
          const x = left(column);
          const y = top(row);
          const w = widthOf(column);
          const background = BACKGROUND[[...PRIORITY].reverse().find(has) ?? "changed"];
          return (
            <g
              key={`${row}-${column}`}
              opacity={columns[column]?.faded ? 0.4 : undefined}
              className={step === undefined ? undefined : "sketch-step"}
              style={step === undefined ? undefined : ({ "--step": step } as CSSProperties)}
            >
              {background ? (
                <rect x={x} y={y} width={w} height={ROW} style={{ fill: background }} />
              ) : null}
              {has("readonly") ? (
                <rect x={x} y={y} width={w} height={ROW} fill={`url(#${id}hatch)`} />
              ) : null}
              {has("unmounted") ? (
                <rect
                  x={x + 3}
                  y={y + 4}
                  width={w - 6}
                  height={ROW - 8}
                  fill="none"
                  strokeDasharray="2 3"
                  style={{ stroke: "var(--muted-foreground)" }}
                  opacity="0.6"
                />
              ) : null}
              {text(
                value,
                column,
                y + ROW / 2,
                has("pending")
                  ? { fill: "var(--muted-foreground)", fontStyle: "italic" }
                  : has("readonly")
                    ? { fill: "var(--muted-foreground)" }
                    : has("composing")
                      ? { textDecoration: "underline" }
                      : undefined,
              )}
              {has("editing") ? (
                <path
                  d={`M1 1h${w - 2}v${ROW - 2}h${2 - w}zM${10 + value.length * 6.6} 6v${ROW - 12}`}
                  transform={`translate(${x} ${y})`}
                  fill="none"
                  strokeWidth="2"
                  style={{ stroke: ACCENT }}
                />
              ) : null}
              {checked === undefined ? null : <Box x={x + 9} y={y + 7} checked={checked} />}
              {has("changed") ? (
                <path
                  d={`M${x + w - 8} ${y}h8v8z`}
                  style={{ fill: "var(--gridly-color-changed-marker)" }}
                />
              ) : null}
              {has("invalid") ? (
                <path
                  d={wave(x, y + ROW - 3, w)}
                  fill="none"
                  strokeWidth="1.2"
                  style={{ stroke: ERROR }}
                />
              ) : null}
              {has("target") ? (
                <rect
                  x={x + 1}
                  y={y + 1}
                  width={w - 2}
                  height={ROW - 2}
                  fill="none"
                  strokeDasharray="4 3"
                  style={{ stroke: ACCENT }}
                />
              ) : null}
            </g>
          );
        }),
      )}

      {empty ? (
        <text
          x={tableWidth / 2}
          y={tableHeight - ROW / 2}
          textAnchor="middle"
          dominantBaseline="central"
          style={{ fill: "var(--muted-foreground)" }}
        >
          {empty}
        </text>
      ) : null}

      {/* Grid lines, over the backgrounds. */}
      <g style={{ stroke: "var(--border)" }} fill="none">
        {rows.map((_, row) => (
          <path key={row} d={`M0 ${top(row)}H${tableWidth}`} />
        ))}
        {widths.slice(1).map((_, index) => (
          <path key={index} d={`M${left(index + 1)} 0V${tableHeight - (empty ? ROW : 0)}`} />
        ))}
        {empty ? <path d={`M0 ${tableHeight - ROW}H${tableWidth}`} /> : null}
        <rect width={tableWidth} height={tableHeight} />
      </g>

      {lastPinned >= 0 ? (
        <rect x={left(lastPinned + 1)} width="12" height={tableHeight} fill={`url(#${id}shadow)`} />
      ) : null}

      {rows.flatMap((cells, row) =>
        cells.map((cell, column) =>
          typeof cell !== "string" &&
          ([] as string[]).concat(cell.mark ?? []).includes("active") ? (
            <rect
              key={`${row}-${column}`}
              x={left(column) + 1}
              y={top(row) + 1}
              width={widthOf(column) - 2}
              height={ROW - 2}
              fill="none"
              strokeWidth="2"
              style={{ stroke: ACCENT }}
            />
          ) : null,
        ),
      )}

      {ghosts.map((ghost, index) => (
        <g key={index}>
          <rect
            x={left(ghost.at[1]) + 2}
            y={top(ghost.at[0]) + 2}
            width={left(ghost.at[1] + ghost.rows[0]!.length) - left(ghost.at[1]) - 4}
            height={ghost.rows.length * ROW - 4}
            fill="none"
            strokeDasharray="4 3"
            style={{ stroke: "var(--muted-foreground)" }}
          />
          {ghost.rows.map((cells, row) =>
            cells.map((value, column) => (
              <g key={`${row}-${column}`}>
                {text(value, ghost.at[1] + column, top(ghost.at[0] + row) + ROW / 2, {
                  fill: "var(--muted-foreground)",
                  textDecoration: "line-through",
                })}
              </g>
            )),
          )}
        </g>
      ))}

      {view ? (
        <rect
          x={left(view[0])}
          y="-3"
          width={left(view[1] + 1) - left(view[0])}
          height={tableHeight + 6}
          rx="3"
          fill="none"
          strokeWidth="2"
          style={{ stroke: ACCENT }}
        />
      ) : null}

      {dropAt !== undefined ? (
        <rect x={left(dropAt) - 2} width="4" height={tableHeight} rx="2" style={{ fill: ACCENT }} />
      ) : null}

      {resize !== undefined ? (
        <g fill="none" strokeWidth="1.8">
          <path d={`M${left(resize + 1)} 0V${tableHeight}`} style={{ stroke: ACCENT }} />
          <path
            d={`M${left(resize + 1) - 7} ${HEAD / 2}h14m-11 -3l-3 3 3 3m8 -6l3 3-3 3`}
            style={{ stroke: ACCENT }}
          />
        </g>
      ) : null}

      {menu ? (
        <g>
          <rect
            x={menuLeft}
            y={HEAD + 2}
            width={menuWidth}
            height={menuHeight}
            rx="3"
            style={{ fill: "var(--card)", stroke: "var(--muted-foreground)" }}
          />
          {menu.items.map((item, index) => {
            const y = HEAD + 17 + index * 22;
            const checked = typeof item === "string" ? undefined : item.checked;
            return (
              <g key={index}>
                {checked === undefined ? null : (
                  <Box x={menuLeft + 9} y={y - 6} checked={checked} />
                )}
                <text
                  x={menuLeft + (checked === undefined ? 10 : 28)}
                  y={y}
                  dominantBaseline="central"
                  style={{ fill: "var(--foreground)" }}
                >
                  {typeof item === "string" ? item : item.label}
                </text>
              </g>
            );
          })}
        </g>
      ) : null}

      {handle ? (
        <rect
          x={left(handle[1] + 1) - 4.5}
          y={top(handle[0] + 1) - 4.5}
          width="9"
          height="9"
          style={{ fill: ACCENT, stroke: "var(--card)" }}
        />
      ) : null}

      {overlay?.draw(cellBox)}

      {arrow ? <Arrow from={at(arrow.from)} to={at(arrow.to)} both={arrow.both} /> : null}

      {touch ? (
        <g transform={`translate(${at(touch).join(" ")})`} style={{ fill: ACCENT, stroke: ACCENT }}>
          <circle r="11" fillOpacity="0.2" strokeWidth="1.5" />
          <circle r="4" />
        </g>
      ) : null}

      {pointer ? (
        <path
          transform={`translate(${at(pointer).join(" ")})`}
          d="M0 0v15l4-3.5 2.6 6 3-1.3-2.6-5.8H12z"
          strokeLinejoin="round"
          style={{ fill: "var(--foreground)", stroke: "var(--card)" }}
        />
      ) : null}

      {error ? (
        <g>
          <rect
            y={errorTop}
            width={errorWidth}
            height={errorHeight}
            rx="3"
            style={{ fill: "var(--card)", stroke: ERROR }}
          />
          {error.map((line, index) => (
            <text
              key={line}
              x="8"
              y={errorTop + 13 + index * 18}
              dominantBaseline="central"
              style={{ fill: ERROR }}
            >
              {line}
            </text>
          ))}
        </g>
      ) : null}
    </svg>
  );
}

function Box({ x, y, checked }: { x: number; y: number; checked: boolean }) {
  return (
    <>
      <rect
        x={x}
        y={y}
        width="12"
        height="12"
        rx="2"
        style={{
          fill: checked ? ACCENT : "var(--card)",
          stroke: checked ? ACCENT : "var(--muted-foreground)",
        }}
      />
      {checked ? (
        <path
          d={`M${x + 3} ${y + 6}l2 2 4-4`}
          fill="none"
          strokeWidth="1.6"
          style={{ stroke: "var(--card)" }}
        />
      ) : null}
    </>
  );
}

function Arrow({
  from,
  to,
  both,
}: {
  from: [number, number];
  to: [number, number];
  both?: boolean | undefined;
}) {
  const angle = (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI;
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const tail = both ? "M7 -5L0 0l7 5" : "";
  const path = `M0 0H${length}M${length - 7} -5L${length} 0l-7 5${tail}`;
  return (
    <g
      transform={`translate(${from.join(" ")}) rotate(${angle})`}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* A halo, so the line stays clear over text. */}
      <path d={path} strokeWidth="5" style={{ stroke: "var(--card)" }} />
      <path d={path} strokeWidth="2" style={{ stroke: ACCENT }} />
    </g>
  );
}
