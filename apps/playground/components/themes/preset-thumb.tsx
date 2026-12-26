import { modes, paletteOf, type ThemeConfig } from "./theme";

const WIDTH = 62;
const HEIGHT = 58;

/** A theme as two small grids, light and dark. */
export function PresetThumb({ theme }: { theme: ThemeConfig }) {
  const radius = Math.min(theme.radius, 6);
  return (
    <svg aria-hidden="true" viewBox="-1 -1 132 60" className="block w-full">
      {modes.map((mode, index) => {
        const colors = paletteOf(theme, mode);
        return (
          <g key={mode} transform={`translate(${index * (WIDTH + 6)} 0)`} fill="none">
            <rect
              width={WIDTH}
              height={HEIGHT}
              rx={radius}
              fill={colors.bg}
              stroke={colors.border}
            />
            <path
              d={`M.5 14V${radius}Q.5.5 ${radius} .5H${WIDTH - radius}Q${WIDTH - 0.5}.5 ${WIDTH - 0.5} ${radius}V14Z`}
              fill={colors["header-bg"]}
            />
            <path d="M0 14H62M0 25H62M0 36H62M0 47H62M31 14V58" stroke={colors.border} />
            <rect x="31.5" y="36.5" width="30" height="10" fill={colors.selection} />
            <path d="M6 7h14M37 7h12" stroke={colors["header-text"]} strokeWidth="3" />
            <path
              d="M6 20h16M6 31h12M6 42h18M6 53h11M37 20h9M37 42h13M37 53h8"
              stroke={colors.text}
              strokeOpacity="0.55"
              strokeWidth="2.5"
            />
            <rect
              x="32"
              y="26"
              width="29"
              height="9.5"
              stroke={colors["active-ring"]}
              strokeWidth="2"
            />
          </g>
        );
      })}
    </svg>
  );
}
