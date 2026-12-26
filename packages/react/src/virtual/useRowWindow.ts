import { useLayoutEffect, useReducer, useState, type RefObject } from "react";
import { createRowWindow, type RowWindowOptions } from "./rowWindow.js";

/**
 * The rows to mount in a scroll container. The first render, on the server and when hydrating,
 * assumes `initialHeight`.
 */
export function useRowWindow(
  scrollRef: RefObject<HTMLElement | null>,
  initialHeight: number,
  options: RowWindowOptions,
) {
  const [, render] = useReducer((version: number) => version + 1, 0);
  const [rows] = useState(() => createRowWindow(initialHeight, render));
  rows.update(options);
  useLayoutEffect(
    () => (scrollRef.current === null ? undefined : rows.attach(scrollRef.current)),
    [rows, scrollRef],
  );
  return { rows, ...rows.compute() };
}
