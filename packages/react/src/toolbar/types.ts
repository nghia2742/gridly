import type { ReactNode } from "react";

/** A built-in button of the toolbar. */
export type GridToolbarAction =
  "undo" | "redo" | "addRow" | "find" | "columns" | "exportCsv" | "discard" | "save";

/** A button of your own, in the toolbar or in the right-click menu. */
export interface GridToolbarButton {
  /** Tells your buttons apart. */
  id: string;
  label: string;
  /** With an icon, the label can go away when the toolbar gets narrow. */
  icon?: ReactNode;
  onSelect: () => void;
  disabled?: boolean;
}

/** A control of your own in the toolbar. It is never collapsed. */
export interface GridToolbarCustom {
  id: string;
  render: () => ReactNode;
}

/** One entry of `toolbar`. `"default"` stands for the default set, `"|"` for a separator. */
export type GridToolbarItem =
  GridToolbarAction | "default" | "|" | GridToolbarButton | GridToolbarCustom;

/** What the `rowMenu` function receives: the rows the menu is for and the clicked column. */
export interface GridRowMenuContext {
  rowIds: string[];
  columnId: string;
}
