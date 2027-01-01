import type { CSSProperties, ReactNode } from "react";
import type { NormalizedOption } from "../editing/options.js";

/** The label of one choice, as a colored tag when its option has a `color`. */
export function choiceLabel(
  option: NormalizedOption | undefined,
  value: unknown,
): ReactNode {
  const label = option?.label ?? (value == null ? "" : String(value));
  if (option?.color === undefined) return label;
  return (
    <span className="gridly-tag" style={{ "--gridly-tag-tint": option.color } as CSSProperties}>
      {label}
    </span>
  );
}
