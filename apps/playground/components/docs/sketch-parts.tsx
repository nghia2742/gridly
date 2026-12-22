import type { ReactNode } from "react";
import type { SketchCellBox } from "@/components/docs/grid-sketch";

/**
 * More pieces of the docs drawings, in the style of `GridSketch`: what opens
 * over a cell (through its `overlay`), and the few things around a table.
 * Like the table, they are decoration.
 */

type Box = ReturnType<SketchCellBox>;

const ACCENT = "var(--primary)";
const ERROR = "var(--gridly-color-error)";
const MUTED = "var(--muted-foreground)";
const TEXT = "var(--foreground)";
const CARD = "var(--card)";

/** A rough width of 13px text, to size boxes on the server. */
const widthOf = (text: string) => Math.ceil(text.length * 6.6);

function Label({
  x,
  y,
  children,
  fill = TEXT,
  anchor = "start",
  weight,
  size,
}: {
  x: number;
  y: number;
  children: ReactNode;
  fill?: string;
  anchor?: "start" | "middle" | "end";
  weight?: number | undefined;
  size?: number;
}) {
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      dominantBaseline="central"
      fontWeight={weight}
      fontSize={size}
      style={{ fill }}
    >
      {children}
    </text>
  );
}

/** The open text or number editor of a cell, with a caret. */
export function CellInput({ box, value }: { box: Box; value: string }) {
  return (
    <g>
      <rect
        x={box.x + 1}
        y={box.y + 1}
        width={box.width - 2}
        height={box.height - 2}
        strokeWidth="2"
        style={{ fill: CARD, stroke: ACCENT }}
      />
      <Label x={box.x + 8} y={box.y + box.height / 2}>
        {value}
        {/* Part of the text, so it follows the last letter in any font. Safari does not
            pass the baseline of the text on to it. */}
        <tspan dx="-1" dominantBaseline="central" fontWeight="200">
          |
        </tspan>
      </Label>
    </g>
  );
}

/** The width of a `CellMessage`, to make room for it. */
export const messageWidth = (text: string) => widthOf(text) + 8;

/** The message that floats under a cell. */
export function CellMessage({ box, text }: { box: Box; text: string }) {
  return (
    <g>
      <rect
        x={box.x}
        y={box.y + box.height + 1}
        width={messageWidth(text)}
        height="21"
        rx="3"
        style={{ fill: CARD, stroke: ERROR }}
      />
      <Label x={box.x + 7} y={box.y + box.height + 12} fill={ERROR} size={12}>
        {text}
      </Label>
    </g>
  );
}

/** The open list of a select, under its cell. */
export function SelectList({
  box,
  options,
  current,
}: {
  box: Box;
  options: string[];
  /** The highlighted option. */
  current: number;
}) {
  const top = box.y + box.height + 1;
  return (
    <g>
      <rect
        x={box.x}
        y={top}
        width={box.width}
        height={options.length * 22 + 6}
        rx="3"
        style={{ fill: CARD, stroke: MUTED }}
      />
      <rect
        x={box.x + 1}
        y={top + 3 + current * 22}
        width={box.width - 2}
        height="22"
        style={{ fill: `color-mix(in oklab, ${ACCENT} 22%, ${CARD})` }}
      />
      {options.map((option, index) => (
        <Label key={option} x={box.x + 8} y={top + 14 + index * 22}>
          {option}
        </Label>
      ))}
    </g>
  );
}

/** The arrow of a closed select, at the right of its cell. */
export function Chevron({ box }: { box: Box }) {
  return (
    <path
      d={`M${box.x + box.width - 15} ${box.y + box.height / 2 - 2}l4 4 4-4`}
      fill="none"
      strokeWidth="1.5"
      style={{ stroke: MUTED }}
    />
  );
}

/** A custom cell: its value as a badge. `strong` uses the accent. */
export function Badge({ box, label, strong }: { box: Box; label: string; strong?: boolean }) {
  return (
    <g>
      <rect
        x={box.x + 7}
        y={box.y + 4}
        width={widthOf(label) + 14}
        height={box.height - 8}
        rx={(box.height - 8) / 2}
        style={{
          fill: strong ? `color-mix(in oklab, ${ACCENT} 16%, ${CARD})` : CARD,
          stroke: strong ? ACCENT : MUTED,
        }}
      />
      <Label x={box.x + 14} y={box.y + box.height / 2} size={12}>
        {label}
      </Label>
    </g>
  );
}

function Frame({
  width,
  height,
  children,
}: {
  width: number;
  height: number;
  children: ReactNode;
}) {
  return (
    <svg
      aria-hidden="true"
      width={width}
      height={height}
      viewBox={`-1 -1 ${width} ${height}`}
      className="h-auto max-w-full shrink-0 text-[13px] tabular-nums"
    >
      {children}
    </svg>
  );
}

export interface SketchButtonProps {
  label: string;
  primary?: boolean;
  disabled?: boolean;
}

/** The bar above a form: a summary on the left, buttons on the right. */
export function ActionBar({
  summary,
  buttons,
  width = 280,
}: {
  summary: string;
  buttons: SketchButtonProps[];
  width?: number;
}) {
  const widths = buttons.map(({ label }) => widthOf(label) + 18);
  const lefts = widths.map(
    (_, index) => width - widths.slice(index).reduce((sum, value) => sum + value + 6, -6),
  );
  return (
    <Frame width={width + 2} height={28}>
      <Label x={0} y={13} fill={MUTED}>
        {summary}
      </Label>
      {buttons.map(({ label, primary, disabled }, index) => (
        <g key={label} opacity={disabled ? 0.55 : undefined}>
          <rect
            x={lefts[index]}
            width={widths[index]}
            height="26"
            rx="4"
            style={{ fill: primary ? ACCENT : CARD, stroke: primary ? ACCENT : MUTED }}
          />
          <Label
            x={lefts[index]! + widths[index]! / 2}
            y={13}
            anchor="middle"
            fill={primary ? CARD : TEXT}
          >
            {label}
          </Label>
        </g>
      ))}
    </Frame>
  );
}

/** The error list under a form: a count, then one line for each error. */
export function ErrorLines({
  count,
  items,
  more,
  current,
  width = 280,
}: {
  count: string;
  items: string[];
  /** The line about errors that are not listed. */
  more?: string;
  /** The item under the pointer. */
  current?: number;
  width?: number;
}) {
  const height = 22 + items.length * 22 + (more ? 22 : 0);
  return (
    <Frame width={width + 2} height={height + (current === undefined ? 2 : 14)}>
      <Label x={0} y={10} weight={600}>
        {count}
      </Label>
      {items.map((item, index) => (
        <g key={item}>
          {index === current ? (
            <rect
              y={22 + index * 22}
              width={width}
              height="22"
              rx="3"
              style={{ fill: `color-mix(in oklab, ${ERROR} 12%, ${CARD})` }}
            />
          ) : null}
          <Label x={6} y={33 + index * 22} fill={ERROR}>
            {item}
          </Label>
        </g>
      ))}
      {more ? (
        <Label x={6} y={33 + items.length * 22} fill={MUTED}>
          {more}
        </Label>
      ) : null}
      {current === undefined ? null : (
        <path
          transform={`translate(${width - 40} ${34 + current * 22})`}
          d="M0 0v15l4-3.5 2.6 6 3-1.3-2.6-5.8H12z"
          strokeLinejoin="round"
          style={{ fill: TEXT, stroke: CARD }}
        />
      )}
    </Frame>
  );
}

/** A box for code outside the grid, such as a server or a function of the app. */
export function ServerBox({
  lines,
  width = 130,
  tone,
}: {
  /** The first line is the name. */
  lines: string[];
  width?: number;
  tone?: "error" | "off";
}) {
  const height = lines.length * 18 + 16;
  return (
    <Frame width={width + 2} height={height + 2}>
      <rect
        width={width}
        height={height}
        rx="4"
        strokeDasharray={tone === "off" ? "4 3" : undefined}
        style={{ fill: CARD, stroke: tone === "error" ? ERROR : MUTED }}
      />
      {lines.map((line, index) => (
        <Label
          key={line}
          x={width / 2}
          y={17 + index * 18}
          anchor="middle"
          weight={index === 0 ? 600 : undefined}
          fill={tone === "error" && index > 0 ? ERROR : tone === "off" ? MUTED : TEXT}
        >
          {line}
        </Label>
      ))}
    </Frame>
  );
}

/** Things one under another, such as a bar, a table and its errors. */
export function Stack({ children }: { children: ReactNode }) {
  return <div className="flex min-w-0 flex-col items-center gap-2">{children}</div>;
}
