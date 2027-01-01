import { useEffect, useReducer } from "react";
import type { Pending } from "./model.js";

/** How long one slice of a sort runs before the page gets a turn. */
const SLICE_MS = 12;

/** Runs a pending sort in slices, and renders again when it is done. */
export function useSlices(pending: Pending | null): void {
  const [, done] = useReducer((count: number) => count + 1, 0);
  useEffect(() => {
    if (pending === null) return;
    // A message, unlike a timer, is not held back, and the browser still paints between two.
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      if (pending.step(SLICE_MS)) done();
      else port2.postMessage(null);
    };
    port2.postMessage(null);
    return () => {
      port1.close();
      port2.close();
    };
  }, [pending]);
}
