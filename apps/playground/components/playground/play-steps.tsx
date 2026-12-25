"use client";

import { createContext, useContext, useState, useSyncExternalStore, type ReactNode } from "react";
import { withTask } from "@/components/docs/gestures";

/** The steps of "How to play", ticked by what the reader does on the playground grid. */
export type PlayStep =
  | "edit"
  | "paste"
  | "undo"
  | "range"
  | "fill"
  | "copy"
  | "menu"
  | "arrange"
  | "restore"
  | "bad"
  | "find"
  | "save";

/** A store of its own, so a tick renders the steps again but not the grid. */
function createStore() {
  let done: ReadonlySet<PlayStep> = new Set();
  const listeners = new Set<() => void>();
  return {
    done: () => done,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    tick: (step: PlayStep) => {
      const next = withTask(done, step);
      if (next === done) return;
      done = next;
      listeners.forEach((listener) => listener());
    },
  };
}

const PlayContext = createContext<ReturnType<typeof createStore> | null>(null);

/** Joins the grid and the steps of one page. */
export function PlayProvider({ children }: { children: ReactNode }) {
  const [store] = useState(createStore);
  return <PlayContext value={store}>{children}</PlayContext>;
}

function useStore() {
  const store = useContext(PlayContext);
  if (store === null) throw new Error("PlayProvider is missing");
  return store;
}

export const usePlayTick = () => useStore().tick;

export function useDoneSteps() {
  const { subscribe, done } = useStore();
  return useSyncExternalStore(subscribe, done, done);
}
