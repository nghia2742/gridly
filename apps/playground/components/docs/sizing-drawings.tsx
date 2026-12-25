import type { ReactNode } from "react";

/** Schematic drawings for the sizing page: a browser window, boxes and rows. Decoration only. */

const LINE = { stroke: "var(--border)" };
const FRAME = { stroke: "var(--muted-foreground)", fill: "var(--card)" };
const ACCENT = "var(--primary)";
const TEXT = { fill: "var(--foreground)" };
const MUTED = { fill: "var(--muted-foreground)" };

function Svg({ width, height, children }: { width: number; height: number; children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="h-auto max-w-full shrink-0 text-[13px] tabular-nums"
    >
      {children}
    </svg>
  );
}

/** A window of a browser, with its top bar. */
function Page() {
  return (
    <g fill="none">
      <rect x="0.5" y="0.5" width="149" height="159" rx="6" style={FRAME} />
      <path d="M1 18h148" style={FRAME} />
      <path d="M9 9.5h2m4 0h2m4 0h2" strokeWidth="2" style={FRAME} />
    </g>
  );
}

/** A grid: its box, header, row lines and a scrollbar. */
function Box({
  y,
  height,
  x = 14,
  width = 100,
}: Record<"y" | "height", number> & { x?: number; width?: number }) {
  const lines = Math.floor((height - 1) / 16);
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        style={{ fill: "var(--card)", stroke: ACCENT }}
      />
      <rect
        x={x + 1}
        y={y + 1}
        width={width - 2}
        height="15"
        style={{ fill: "var(--secondary)" }}
      />
      {Array.from({ length: lines }, (_, line) => (
        <path key={line} d={`M${x} ${y + 16 * (line + 1)}h${width}`} style={LINE} />
      ))}
      <rect
        x={x + width - 6}
        y={y + 20}
        width="3"
        height={height / 3}
        rx="1.5"
        style={{ fill: ACCENT }}
      />
    </g>
  );
}

/** A dimension line with a label beside it. */
function Measure({
  y,
  height,
  label,
  x = 122,
}: {
  y: number;
  height: number;
  label: string;
  x?: number;
}) {
  return (
    <g>
      <path
        d={`M${x} ${y}v${height}M${x - 4} ${y}h8M${x - 4} ${y + height}h8`}
        fill="none"
        strokeWidth="1.5"
        style={{ stroke: ACCENT }}
      />
      <text x={x + 8} y={y + height / 2} dominantBaseline="central" fontWeight="600" style={TEXT}>
        {label}
      </text>
    </g>
  );
}

export function PixelHeight() {
  return (
    <Svg width={150} height={160}>
      <Page />
      <Box y={30} height={96} width={84} />
      <Measure y={30} height={96} label="400" x={106} />
    </Svg>
  );
}

export function ViewportHeight() {
  return (
    <Svg width={212} height={160}>
      <Page />
      <Box y={19} height={85} width={84} />
      <Measure y={19} height={85} label="60vh" x={106} />
      <Measure y={19} height={141} label="100vh" x={158} />
    </Svg>
  );
}

export function PercentHeight() {
  return (
    <Svg width={150} height={160}>
      <Page />
      <rect x="8" y="42" width="86" height="108" fill="none" strokeDasharray="4 3" style={FRAME} />
      <text x="8" y="32" dominantBaseline="central" style={MUTED}>
        parent
      </text>
      <Box y={46} height={100} width={74} />
      <Measure y={42} height={108} label="100%" x={102} />
    </Svg>
  );
}

export function SaveBar() {
  return (
    <Svg width={150} height={160}>
      <Page />
      <Box y={30} height={80} width={72} />
      <Measure y={30} height={80} label="height" x={94} />
      <rect x="14" y="116" width="72" height="24" fill="none" strokeDasharray="4 3" style={FRAME} />
      <rect x="46" y="120" width="36" height="16" rx="3" style={{ fill: ACCENT }} />
      <text
        x="64"
        y="128.5"
        textAnchor="middle"
        dominantBaseline="central"
        style={{ fill: "var(--card)" }}
      >
        Save
      </text>
    </Svg>
  );
}

/** Ten thousand rows, of which only those in view and a few around them are in the page. */
export function RowWindow() {
  const rows = [
    ["41", ""],
    ["42", "none"],
    ["43", "extra"],
    ["44", "view"],
    ["45", "view"],
    ["46", "view"],
    ["47", "view"],
    ["48", "extra"],
    ["49", "none"],
    ["50", ""],
  ];
  return (
    <Svg width={292} height={rows.length * 20 + 8}>
      {rows.map(([row, kind], index) => {
        const y = 4 + index * 20;
        const mounted = kind === "view" || kind === "extra";
        return (
          <g key={row}>
            <rect
              x="4"
              y={y + 1}
              width="150"
              height="18"
              strokeDasharray={mounted ? undefined : "2 3"}
              style={{
                fill: mounted ? "var(--card)" : "none",
                stroke: mounted ? "var(--border)" : "var(--muted-foreground)",
              }}
              opacity={mounted ? 1 : 0.5}
            />
            {mounted ? (
              <text
                x="12"
                y={y + 10}
                dominantBaseline="central"
                style={kind === "view" ? TEXT : MUTED}
              >
                Row {row}
              </text>
            ) : null}
          </g>
        );
      })}
      <rect
        x="2"
        y="64"
        width="154"
        height="80"
        rx="3"
        fill="none"
        strokeWidth="2"
        style={{ stroke: ACCENT }}
      />
      <path
        d="M164 65h6v78h-6M170 104h6"
        fill="none"
        strokeWidth="1.5"
        style={{ stroke: ACCENT }}
      />
      <text x="182" y="104" dominantBaseline="central" fontWeight="600" style={TEXT}>
        In view
      </text>
      <text x="182" y="54" dominantBaseline="central" style={MUTED}>
        overscan
      </text>
      <text x="182" y="154" dominantBaseline="central" style={MUTED}>
        overscan
      </text>
      <path d="M160 54h16M160 154h16" style={{ stroke: "var(--muted-foreground)" }} />
      <text x="182" y="16" dominantBaseline="central" style={MUTED}>
        not in the page
      </text>
    </Svg>
  );
}

/** A server: two units with a light each. */
export function Server() {
  return (
    <Svg width={44} height={40}>
      {[1, 21].map((y) => (
        <g key={y}>
          <rect x="1" y={y} width="42" height="17" rx="3" style={FRAME} />
          <circle cx="9" cy={y + 8.5} r="2.5" style={{ fill: ACCENT }} />
          <path d={`M20 ${y + 8.5}h16`} style={FRAME} />
        </g>
      ))}
    </Svg>
  );
}
