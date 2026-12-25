import { useId, type CSSProperties } from "react";

/**
 * The same small grid, painted only with Gridly's own tokens, so a palette on a
 * wrapper changes it as it changes a real grid. `numbers` adds the markers that
 * the token list beside it refers to, from 1 in the order of that list.
 */

const token = (name: string) => `var(--gridly-${name})`;
const WIDTH = 72;
const ROW = 28;
const ROWS = [
  ["Ada", "Data"],
  ["Bo", "Ops"],
  ["Cy", "Web"],
  ["Di", "QA"],
];

/** Marker centres, in the order of the token list. */
const MARKERS: Array<[number, number]> = [
  [196, 126], // background
  [44, 126], // text
  [132, 14], // header background
  [130, 70], // selected cell
  [124, 98], // active cell background
  [144, 84], // active ring
  [139, 128], // fill handle
  [78, 141], // pin shadow
  [196, 40], // changed marker
  [205, 98], // invalid cell
  [0, 56], // cell padding
  [216, 140], // corner radius
];

export function ThemeGrid({
  theme,
  style,
  numbers = false,
}: {
  theme: "light" | "dark";
  /** Token overrides, as a stylesheet of your own would set them. */
  style?: CSSProperties;
  numbers?: boolean;
}) {
  const shadow = useId();
  const pad = numbers ? 12 : 1;
  const width = WIDTH * 3;
  const height = ROW * (ROWS.length + 1);
  const cell = (row: number, column: number) => ({
    x: column * WIDTH,
    y: ROW * (row + 1),
    width: WIDTH,
    height: ROW,
  });
  return (
    <div data-gridly-theme={theme} style={style} className="max-w-full">
      <svg
        aria-hidden="true"
        width={(width + pad * 2) * (numbers ? 1.4 : 1)}
        height={(height + pad * 2) * (numbers ? 1.4 : 1)}
        viewBox={`${-pad} ${-pad} ${width + pad * 2} ${height + pad * 2}`}
        className="h-auto max-w-full text-[13px]"
      >
        {/* Clipped to the radius, as the real grid clips its header. */}
        <g style={{ clipPath: `inset(0 round ${token("border-radius")})` }}>
          <g style={{ fill: token("color-bg") }}>
            <rect width={width} height={height} style={{ rx: token("border-radius") }} />
          </g>
          <path d={`M0 ${ROW}V0H${width}V${ROW}Z`} style={{ fill: token("color-header-bg") }} />
          <rect {...cell(1, 1)} style={{ fill: token("color-selection-bg") }} />
          <rect {...cell(2, 1)} style={{ fill: token("color-active-bg") }} />
          <rect {...cell(2, 2)} style={{ fill: token("color-invalid-bg") }} />
          <path d={`M${width - 8} ${ROW}h8v8z`} style={{ fill: token("color-changed-marker") }} />
          <path
            d={`M${WIDTH * 2 + 6} ${ROW * 4 - 4}q1.5 -3 3 0t3 0${"t3 0t3 0".repeat(9)}`}
            fill="none"
            style={{ stroke: token("color-error") }}
          />
        </g>
        <g fill="none" style={{ stroke: token("color-border") }}>
          {ROWS.map((_, row) => (
            <path key={row} d={`M0 ${ROW * (row + 1)}H${width}`} />
          ))}
          <path d={`M${WIDTH} 0V${height}M${WIDTH * 2} 0V${height}`} />
          <rect width={width} height={height} style={{ rx: token("border-radius") }} />
        </g>
        <linearGradient id={shadow}>
          <stop offset="0" style={{ stopColor: token("color-pin-shadow") }} />
          <stop offset="1" style={{ stopColor: "transparent" }} />
        </linearGradient>
        <rect x={WIDTH} width="12" height={height} fill={`url(#${shadow})`} />
        <rect
          x={WIDTH + 1}
          y={ROW * 3 + 1}
          width={WIDTH - 2}
          height={ROW - 2}
          fill="none"
          strokeWidth="2"
          style={{ stroke: token("color-active-ring") }}
        />
        <rect
          x={WIDTH * 2 - 4.5}
          y={ROW * 4 - 4.5}
          width="9"
          height="9"
          style={{ fill: token("color-fill-handle") }}
        />
        {/* The drawing pin of a pinned column. */}
        <path
          d="M8 9h7M9.5 9v5M13.5 9v5M8 14h7M11.5 14v5"
          fill="none"
          strokeWidth="1.3"
          style={{ stroke: token("color-active-ring") }}
        />
        {["Name", "Team", "Score"].map((label, column) => (
          <text
            key={label}
            x={column * WIDTH + (column === 0 ? 22 : 10)}
            y={ROW / 2}
            dominantBaseline="central"
            fontWeight="600"
            style={{ fill: token("color-header-text") }}
          >
            {label}
          </text>
        ))}
        {ROWS.flatMap(([name, team], row) =>
          [name, team, ["92", "78", "n/a", "64"][row]].map((value, column) => (
            <text
              key={`${row}-${column}`}
              x={column * WIDTH + 10}
              y={ROW * (row + 1.5)}
              dominantBaseline="central"
              style={{ fill: token("color-text") }}
            >
              {value}
            </text>
          )),
        )}
        {numbers
          ? MARKERS.map(([x, y], index) => (
              // The site's colors, so a marker reads on any palette.
              <g key={index}>
                <circle
                  cx={x}
                  cy={y}
                  r="9"
                  style={{ fill: "var(--foreground)", stroke: "var(--card)" }}
                />
                <text
                  x={x}
                  y={y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontWeight="700"
                  className="text-[11px]"
                  style={{ fill: "var(--background)" }}
                >
                  {index + 1}
                </text>
              </g>
            ))
          : null}
      </svg>
    </div>
  );
}
