"use client";

import type { MouseEvent, ReactNode, SyntheticEvent } from "react";
import { isLinkGesture } from "../focus/domFocus.js";

const stop = (event: SyntheticEvent) => event.stopPropagation();

/**
 * The address of a `link` or `email` cell. A click on it does what a click on any
 * cell does; Ctrl/Cmd+click, Ctrl/Cmd+Enter on the cell, or the button at its end
 * (shown in the active cell, for touch) opens it.
 */
export function CellLink({
  href,
  text,
  hint,
}: {
  href: string;
  text: string;
  hint: string;
}): ReactNode {
  // A new tab for a page; a mail program needs none.
  const shared = {
    href,
    ...(href.startsWith("mailto:") ? {} : { target: "_blank", rel: "noopener noreferrer" }),
    // Tab goes from grid to page, not through every link.
    tabIndex: -1,
    draggable: false,
  };
  return (
    <span className="gridly-link-cell" data-gridly-address="">
      <a
        {...shared}
        className="gridly-link"
        data-gridly-link=""
        title={hint}
        onMouseDown={(event: MouseEvent) => {
          // The focus belongs to the cell.
          if (event.button === 0) event.preventDefault();
          if (isLinkGesture(event)) event.stopPropagation();
        }}
        onClick={(event) => {
          if (isLinkGesture(event)) event.stopPropagation();
          else event.preventDefault();
        }}
      >
        {text}
      </a>
      <a
        {...shared}
        className="gridly-link-open"
        aria-hidden="true"
        title={hint}
        onPointerDown={stop}
        onMouseDown={(event) => {
          event.preventDefault();
          event.stopPropagation();
        }}
        onClick={stop}
        onDoubleClick={stop}
      >
        ↗
      </a>
    </span>
  );
}
