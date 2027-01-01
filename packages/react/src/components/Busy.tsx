import { useEffect, useState, type SyntheticEvent } from "react";

/** From this many cells on, a paste runs in slices and shows that it is working. */
export const BUSY_PASTE_FROM = 20_000;
/** Work shorter than this shows nothing, so that it does not flash. */
const DELAY_MS = 300;

/** True once `active` has lasted a while. */
export function useDelayed(active: boolean): boolean {
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => setLate(true), DELAY_MS);
    return () => {
      clearTimeout(timer);
      setLate(false);
    };
  }, [active]);
  return active && late;
}

/** Keeps the keys and presses that could change the cells from them; Escape cancels. */
export function guard(event: SyntheticEvent, cancel: () => void): void {
  const { target, currentTarget, nativeEvent, type } = event;
  // The scrollbars belong to the container itself, and the Cancel button must work.
  if (target === currentTarget && type !== "keydown") return;
  if (target instanceof Element && target.closest(".gridly-busy") !== null) return;
  if (nativeEvent instanceof KeyboardEvent) {
    const { key, ctrlKey, metaKey } = nativeEvent;
    if (key === "Escape") cancel();
    // Reading goes on: moving about and copying.
    else if (/^(Arrow|Page|Home|End|Tab)/.test(key)) return;
    else if ((ctrlKey || metaKey) && key.toLowerCase() === "c") return;
  }
  event.preventDefault();
  event.stopPropagation();
}

/** What the grid is busy with, at the bottom of the view. */
export function BusyStatus({
  label,
  percent,
  cancelLabel,
  onCancel,
  announce,
}: {
  label: string;
  percent?: number | undefined;
  cancelLabel: string;
  onCancel?: (() => void) | undefined;
  /** Left out where the grid tells a screen reader elsewhere. */
  announce?: boolean;
}) {
  return (
    <div className="gridly-busy">
      <div className="gridly-busy-box">
        <span role={announce ? "status" : undefined}>{label}</span>
        {percent === undefined ? null : <span className="gridly-busy-percent">{percent}%</span>}
        {onCancel === undefined ? null : (
          <button type="button" className="gridly-busy-cancel" onClick={onCancel}>
            {cancelLabel}
          </button>
        )}
      </div>
    </div>
  );
}
