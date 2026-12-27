import { useLayoutEffect, useRef } from "react";

/**
 * A layout effect on an element held by a ref: it runs again when the ref holds another element,
 * as when the toolbar comes or goes and the scroll container with it, or when `key` changes.
 */
export function useElementEffect<T extends Element>(
  get: () => T | null,
  attach: (element: T) => (() => void) | void,
  key?: unknown,
): void {
  const current = useRef<{ element: T; key: unknown; stop: (() => void) | void } | null>(null);
  useLayoutEffect(() => {
    const element = get();
    const now = current.current;
    if (now !== null && now.element === element && now.key === key) return;
    now?.stop?.();
    current.current = element === null ? null : { element, key, stop: attach(element) };
  });
  useLayoutEffect(
    () => () => {
      current.current?.stop?.();
      current.current = null;
    },
    [],
  );
}
