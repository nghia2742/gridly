/** Who holds a piece of grid state: a box for your app, a box for the grid, and what passes between. */

const ACCENT = "var(--primary)";
const TEXT = { fill: "var(--foreground)" };
const MUTED = { fill: "var(--muted-foreground)" };

export function StateOwner({ owner }: { owner: "app" | "grid" }) {
  const app = owner === "app";
  const holder = app ? 22 : 200;
  return (
    <svg
      aria-hidden="true"
      width="260"
      height="124"
      viewBox="0 0 260 124"
      className="h-auto max-w-full shrink-0 text-[13px]"
    >
      {[
        [1, "Your app"],
        [179, "Grid"],
      ].map(([x, label]) => {
        const holds = Number(x) === (app ? 1 : 179);
        return (
          <g key={label}>
            <rect
              x={x}
              y="1"
              width="80"
              height="122"
              rx="6"
              strokeWidth={holds ? 2 : 1}
              style={{ fill: "var(--card)", stroke: holds ? ACCENT : "var(--muted-foreground)" }}
            />
            <text x={Number(x) + 40} y="19" textAnchor="middle" fontWeight="600" style={TEXT}>
              {label}
            </text>
          </g>
        );
      })}
      {/* The state itself. */}
      <rect
        x={holder - 14}
        y="50"
        width="66"
        height="26"
        rx="3"
        style={{ fill: `color-mix(in oklab, ${ACCENT} 22%, var(--card))`, stroke: ACCENT }}
      />
      <text x={holder + 19} y="63.5" textAnchor="middle" dominantBaseline="central" style={TEXT}>
        sorting
      </text>
      <g fill="none" strokeWidth="2" style={{ stroke: ACCENT }}>
        {app ? (
          <>
            <path d="M82 46h94m-6-5l6 5-6 5" />
            <path d="M178 92H84m6-5l-6 5 6 5" />
          </>
        ) : (
          <>
            <path d="M82 46h94m-6-5l6 5-6 5" strokeDasharray="5 4" />
            <path d="M178 92H84m6-5l-6 5 6 5" />
          </>
        )}
      </g>
      <text x="130" y="36" textAnchor="middle" style={app ? TEXT : MUTED}>
        {app ? "value" : "default, once"}
      </text>
      <text x="130" y="110" textAnchor="middle" style={app ? TEXT : MUTED}>
        {app ? "change" : "report"}
      </text>
    </svg>
  );
}
