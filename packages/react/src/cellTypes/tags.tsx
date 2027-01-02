import type { CSSProperties, ReactNode } from "react";
import type { NormalizedOption } from "../editing/options.js";

/** The label of one choice, as a colored tag when its option has a `color`. */
export function choiceLabel(option: NormalizedOption | undefined, value: unknown): ReactNode {
  const label = option?.label ?? (value == null ? "" : String(value));
  if (option?.face !== undefined) {
    const { image, only } = option.face;
    return (
      <span className="gridly-person" title={only ? label : undefined}>
        <span className="gridly-avatar" aria-hidden="true">
          {initials(option.face.name)}
          {/* Over the initials, which show again if the picture does not load. */}
          {image === undefined ? null : (
            <img src={image} alt="" onError={(event) => (event.currentTarget.hidden = true)} />
          )}
        </span>
        {/* Hidden from sight only, so that a screen reader still names the person. */}
        <span className={only ? "gridly-person-hidden" : undefined}>{label}</span>
      </span>
    );
  }
  if (option?.color === undefined) return label;
  return (
    <span className="gridly-tag" style={{ "--gridly-tag-tint": option.color } as CSSProperties}>
      {label}
    </span>
  );
}

/** The first letters of the first and the last word. */
function initials(name: string): string {
  const words = name.trim().split(/\s+/);
  const picked = words.length > 1 ? [words[0], words.at(-1)] : [words[0]];
  return picked
    .map((word) => [...(word ?? "")][0] ?? "")
    .join("")
    .toUpperCase();
}
