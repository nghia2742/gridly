import { useCallback, useRef, useState } from "react";

/** Value-or-updater shape accepted by controllable state setters. */
export type StateUpdater<T> = T | ((previous: T) => T);

function resolveUpdater<T>(updater: StateUpdater<T>, previous: T): T {
  return typeof updater === "function" ? (updater as (previous: T) => T)(previous) : updater;
}

/**
 * Single-owner controllable state helper (GRID-023).
 *
 * When `value` is defined, the consumer's prop is authoritative: Gridly never
 * writes an internal copy and only proposes the next value through `onChange`.
 * When `value` is undefined, Gridly owns internal state seeded from
 * `defaultValue` and still reports every change through `onChange`.
 */
export function useControllableState<T>({
  value,
  defaultValue,
  onChange,
}: {
  value: T | undefined;
  defaultValue: T;
  onChange?: ((next: T) => void) | undefined;
}): [T, (updater: StateUpdater<T>) => void] {
  const isControlled = value !== undefined;
  const [internalValue, setInternalValue] = useState<T>(defaultValue);
  const current = isControlled ? (value as T) : internalValue;

  // Latest-ref pattern so table callbacks and async clipboard handlers always
  // resolve updaters against the current authoritative value and callback.
  const currentRef = useRef(current);
  const controlledRef = useRef(isControlled);
  const onChangeRef = useRef(onChange);
  currentRef.current = current;
  controlledRef.current = isControlled;
  onChangeRef.current = onChange;

  const setValue = useCallback((updater: StateUpdater<T>) => {
    const next = resolveUpdater(updater, currentRef.current);
    if (!controlledRef.current) {
      currentRef.current = next;
      setInternalValue(next);
    }
    onChangeRef.current?.(next);
  }, []);

  return [current, setValue];
}
