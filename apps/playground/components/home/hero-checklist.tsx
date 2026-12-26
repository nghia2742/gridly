"use client";

import Link from "next/link";
import { useRef, type CSSProperties, type PointerEvent } from "react";
import { useIsMac } from "@/components/keys";

type ChecklistItem = { label: string; href: string };

const items: ChecklistItem[] = [
  { label: "Typed columns and custom editors", href: "/docs/custom-cells" },
  { label: "Validation with Zod or a function", href: "/docs/editing" },
  { label: "Paste from Excel and Google Sheets", href: "/docs/selection-clipboard" },
  { label: "Undo every edit, paste and fill", href: "/docs/fill-undo" },
  { label: "Sorting, filters and column menus", href: "/docs/sorting-filtering" },
  { label: "Bulk-edit forms with an error list", href: "/docs/forms" },
  { label: "CSV import and export", href: "/docs/csv" },
  { label: "1,000,000 rows, virtualized", href: "/playground" },
  { label: "Light, dark and your own theme", href: "/docs/theming" },
];

/** How far the clipboard turns toward the pointer, in degrees. */
const TILT = 9;

/**
 * A clipboard standing out of the hero in 3D, with the list of what the grid does,
 * each line ticked and linked to its guide. It turns a little toward the pointer.
 */
export function HeroChecklist({ className }: { className?: string }) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const mac = useIsMac();

  function tilt(x: number, y: number) {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      sceneRef.current?.style.setProperty("--tilt-x", `${(-y * TILT).toFixed(2)}deg`);
      sceneRef.current?.style.setProperty("--tilt-y", `${(x * TILT).toFixed(2)}deg`);
    });
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = event.currentTarget.getBoundingClientRect();
    tilt(
      ((event.clientX - box.left) / box.width) * 2 - 1,
      ((event.clientY - box.top) / box.height) * 2 - 1,
    );
  }

  return (
    <div
      ref={sceneRef}
      className={`hero-clipboard-scene ${className ?? ""}`}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => tilt(0, 0)}
    >
      <aside aria-labelledby="hero-checklist-title" className="hero-clipboard">
        <span aria-hidden="true" className="hero-clipboard-sheet hero-clipboard-sheet--back" />
        <span aria-hidden="true" className="hero-clipboard-sheet hero-clipboard-sheet--middle" />
        <div className="hero-clipboard-paper">
          <p id="hero-checklist-title" className="text-lg font-bold tracking-[-0.01em]">
            What Gridly handles
          </p>
          <p className="mt-0.5 text-sm text-(--clipboard-muted)">So your app does not have to.</p>
          <ul className="hero-clipboard-list mt-4 grid gap-0.5">
            {items.map((item, index) => (
              <li key={item.label} style={{ "--item-index": index } as CSSProperties}>
                <Link href={item.href} className="hero-clipboard-item">
                  <span aria-hidden="true" className="hero-clipboard-box">
                    <svg viewBox="0 0 16 16" fill="none">
                      <path
                        d="M3.5 8.5l3 3 6-7"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                  <span>{item.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <span aria-hidden="true" className="hero-clipboard-clip">
          <span className="hero-clipboard-clip-ring" />
        </span>
      </aside>

      {/* Pieces of the grid floating in front of the board. */}
      <span aria-hidden="true" className="hero-float hero-float--keys">
        <kbd className="hero-key">{mac ? "⌘" : "Ctrl"}</kbd>
        <kbd className="hero-key hero-key--square">Z</kbd>
      </span>
      <span aria-hidden="true" className="hero-float hero-float--error">
        <span className="hero-float-cell">$-4</span>
        <span className="hero-float-note">Price must be 1 or more</span>
      </span>
      <span aria-hidden="true" className="hero-float hero-float--cell">
        <span className="hero-float-cell hero-float-cell--active">$120</span>
      </span>
    </div>
  );
}
