/**
 * Browsers stop working somewhere past 8 million pixels. Firefox keeps a sticky header stuck only
 * while the scroll position is below 2^29 sixtieths of a pixel (8,947,848px), and lays out nothing
 * past 17 million; Chrome stops at 33 million. Above `MAX_HEIGHT` the rows are placed in a shorter
 * area: the offset among all rows is the scroll position plus a `shift`. Scrolling keeps the shift,
 * so wheel, touch and keys move by real pixels; only a jump, as from the scrollbar, picks a new
 * shift in proportion.
 */
export const MAX_HEIGHT = 8_000_000;

export const JUMP = 12_000;

/** Closer to an end than this, the scroll position is moved to where it can reach that end. */
export const EDGE = 100_000;

export interface Scroll {
  /** The scroll position of the element. */
  top: number;
  shift: number;
}

export interface Reach {
  /** The furthest the element scrolls. */
  maxTop: number;
  /** The height of all rows less the height the element gives them; 0 below the cap. */
  excess: number;
}

const clamp = (value: number, max: number) => Math.max(0, Math.min(value, max));

/** The offset among all rows that stands at the top of the view. */
export const offsetOf = ({ top, shift }: Scroll): number => top + shift;

/**
 * The state after the element reports `top`. A `scrolling` move goes by real pixels, any other
 * is a jump; without saying, a move up to `JUMP` is scrolling. A
 * shift is in whole pixels: a fraction moves the table by one, which ends a drag of the scrollbar.
 */
export function scrolled(
  before: Scroll,
  top: number,
  { maxTop, excess }: Reach,
  scrolling = Math.abs(top - before.top) <= JUMP,
): Scroll {
  if (excess <= 0) return { top, shift: 0 };
  // The ends are always the ends.
  if (top <= 0) return { top, shift: 0 };
  if (top >= maxTop - 1) return { top, shift: excess };
  if (scrolling) {
    return { top, shift: clamp(before.shift, excess) };
  }
  return { top, shift: Math.round((top / maxTop) * excess) };
}

/**
 * A scroll position to move to, when this one would run into an end of the element before the
 * end of the rows; the offset among all rows stays the same. Undefined when there is none.
 */
export function recentred(scroll: Scroll, { maxTop, excess }: Reach): Scroll | undefined {
  if (excess <= 0) return undefined;
  const offset = offsetOf(scroll);
  const nearStart = scroll.top < EDGE && scroll.shift > 0;
  const nearEnd = maxTop - scroll.top < EDGE && scroll.shift < excess;
  if (!nearStart && !nearEnd) return undefined;
  return placed(offset, { maxTop, excess });
}

/** The scroll state that shows this offset, for a move the grid makes itself. */
export function placed(offset: number, { maxTop, excess }: Reach): Scroll {
  const max = maxTop + Math.max(0, excess);
  const wanted = Math.round(clamp(offset, max));
  if (excess <= 0) return { top: wanted, shift: 0 };
  // Near an end the position is exact, so that scrolling can go on to it; elsewhere it leaves
  // room on both sides.
  const top =
    wanted < 2 * EDGE
      ? wanted
      : wanted > max - 2 * EDGE
        ? wanted - excess
        : Math.round(Math.max(2 * EDGE, Math.min((wanted / max) * maxTop, maxTop - 2 * EDGE)));
  return { top, shift: wanted - top };
}
