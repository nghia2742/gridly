import type { ReactNode } from "react";
import type { GridToolbarAction, GridToolbarButton, GridToolbarItem } from "./types.js";

const DEFAULT_ITEMS: readonly GridToolbarItem[] = [
  "undo",
  "redo",
  "|",
  "addRow",
  "|",
  "find",
  "columns",
  "discard",
  "save",
];

/** One entry of the toolbar that applies to this grid. */
export interface Tool {
  id: string;
  label: string;
  icon?: GridToolbarButton["icon"];
  disabled?: boolean | undefined;
  /** Level from which the button shows its icon alone. */
  iconFrom: number;
  /** Level from which the button is in the three-dot menu. */
  menuFrom: number;
  run: () => void;
  /** A control of the consumer, shown as it is. */
  render?: () => ReactNode;
}

export type Entry = Tool | "|";

/** The level at which nothing happens any more. */
export const LAST_LEVEL = 3;

const NEVER = LAST_LEVEL + 1;

/** Levels of the built-in buttons: when they lose the label, and when they move into the menu. */
const BUILT_IN: Record<
  Exclude<GridToolbarAction, "discard" | "save">,
  Pick<Tool, "iconFrom" | "menuFrom">
> = {
  undo: { iconFrom: 0, menuFrom: NEVER },
  redo: { iconFrom: 0, menuFrom: NEVER },
  addRow: { iconFrom: 2, menuFrom: NEVER },
  find: { iconFrom: 2, menuFrom: LAST_LEVEL },
  columns: { iconFrom: 2, menuFrom: LAST_LEVEL },
  exportCsv: { iconFrom: 1, menuFrom: LAST_LEVEL },
};

/**
 * The entries `items` asks for. `action` returns a built-in button, or undefined when it does
 * not apply to this grid. Discard and Save always stand at the right end, so they come apart.
 */
export function resolveItems(
  items: readonly GridToolbarItem[],
  action: (
    name: GridToolbarAction,
  ) => Pick<Tool, "label" | "icon" | "disabled" | "run"> | undefined,
): { entries: Entry[]; discard: boolean; save: boolean } {
  const entries: Entry[] = [];
  const seen = new Set<string>();
  let discard = false;
  let save = false;
  const add = (item: GridToolbarItem) => {
    if (item === "default") {
      DEFAULT_ITEMS.forEach(add);
    } else if (item === "|") {
      entries.push("|");
    } else if (item === "discard") {
      discard = action(item) !== undefined;
    } else if (item === "save") {
      save = action(item) !== undefined;
    } else if (typeof item === "string") {
      const found = action(item);
      if (found === undefined || seen.has(item)) return;
      seen.add(item);
      entries.push({ id: item, ...found, ...BUILT_IN[item] });
    } else if ("render" in item) {
      const id = `custom:${item.id}`;
      entries.push({
        id,
        label: "",
        render: item.render,
        run: () => {},
        iconFrom: NEVER,
        menuFrom: NEVER,
      });
    } else {
      const hasIcon = item.icon !== undefined && item.icon !== null;
      entries.push({
        id: `button:${item.id}`,
        label: item.label,
        icon: item.icon,
        disabled: item.disabled,
        run: item.onSelect,
        // Without an icon the label cannot go, so the button moves earlier.
        iconFrom: hasIcon ? 1 : NEVER,
        menuFrom: hasIcon ? LAST_LEVEL : 2,
      });
    }
  };
  items.forEach(add);
  return { entries, discard, save };
}

/** The entries without leading, trailing and doubled separators. */
export function trimSeparators(entries: readonly Entry[]): Entry[] {
  const kept: Entry[] = [];
  for (const entry of entries) {
    if (entry === "|" && (kept.length === 0 || kept.at(-1) === "|")) continue;
    kept.push(entry);
  }
  if (kept.at(-1) === "|") kept.pop();
  return kept;
}

/** The entries of the three-dot menu, as groups at the separators. */
export function menuGroups(entries: readonly Entry[], level: number): Tool[][] {
  const groups: Tool[][] = [[]];
  for (const entry of entries) {
    if (entry === "|") groups.push([]);
    else if (level >= entry.menuFrom) groups.at(-1)?.push(entry);
  }
  return groups.filter((group) => group.length > 0);
}
