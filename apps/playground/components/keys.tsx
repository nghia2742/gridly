"use client";

import { Fragment, useSyncExternalStore } from "react";
import { Kbd, KbdGroup } from "@/components/ui/kbd";

const subscribe = () => () => {};

/** Whether shortcuts use Command: on a Mac, and on an iPhone or iPad, whose name for itself has "Mac OS X" too. */
export function useIsMac() {
  return useSyncExternalStore(
    subscribe,
    () => navigator.userAgent.includes("Mac"),
    // The server does not know the device; the page shows Ctrl until it hydrates.
    () => false,
  );
}

function Key({ name, mac }: { name: string; mac: boolean }) {
  if (name === "Ctrl/Cmd") {
    if (!mac) return <Kbd>Ctrl</Kbd>;
    return (
      <Kbd>
        <span aria-hidden="true">⌘</span>
        <span className="sr-only">Command</span>
      </Kbd>
    );
  }
  if (name === "Arrow keys") {
    return (
      <>
        <span className="sr-only">Arrow keys</span>
        {["←", "↑", "↓", "→"].map((arrow) => (
          <Kbd key={arrow} aria-hidden="true">
            {arrow}
          </Kbd>
        ))}
      </>
    );
  }
  return <Kbd>{name === "Escape" ? "Esc" : name}</Kbd>;
}

/** A key, or a combination such as "Ctrl/Cmd + C", as the reader's keyboard has it. */
export function Keys({ children }: { children: string }) {
  const mac = useIsMac();
  return (
    <KbdGroup>
      {children.split(" + ").map((name, index) => (
        <Fragment key={name}>
          {index > 0 ? <span className="sr-only"> + </span> : null}
          <Key name={name} mac={mac} />
        </Fragment>
      ))}
    </KbdGroup>
  );
}
