/** The part of a keyboard event the IME checks read; React and DOM events both fit. */
interface KeyLike {
  key: string;
  keyCode?: number;
  isComposing?: boolean;
}

/**
 * True for a key event that belongs to an input method (IME) and not to the grid.
 *
 * `isComposing` covers events inside a composition. Safari fires `compositionend`
 * before the `keydown` that confirmed the text, so that last Enter reports
 * `isComposing: false`; it still carries `keyCode` 229, as does Chrome's first
 * key of a composition, which arrives as `key: "Process"` before `compositionstart`.
 */
export function isImeKey(event: KeyLike): boolean {
  return event.isComposing === true || event.keyCode === 229 || event.key === "Process";
}

/**
 * True for a key that starts typing into a cell: a single printable character
 * with no shortcut modifier. Keys that start an IME composition are not
 * included; check `isImeKey` for them.
 */
export function isTextKey(
  event: KeyLike & { ctrlKey: boolean; metaKey: boolean; altKey: boolean },
) {
  if (event.ctrlKey || event.metaKey || event.altKey) return false;
  // One user-perceived character; "Enter", "ArrowUp", "F2" and "Dead" are longer.
  return Array.from(event.key).length === 1;
}
