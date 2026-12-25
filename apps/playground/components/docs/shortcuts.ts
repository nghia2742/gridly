export interface Shortcut {
  id: string;
  /** What it does, in a few words. */
  action: string;
  /** Combinations as `Keys` takes them; any one of them works. */
  keys: string[];
  hint?: string;
}

/** Shown on /docs/keyboard; the grid on that page names the ones the reader presses. */
export const shortcuts = {
  move: [
    { id: "move", action: "Move one cell", keys: ["Arrow keys"], hint: "Stops at the edges." },
    {
      id: "extend",
      action: "Select a range",
      keys: ["Shift + Arrow keys"],
      hint: "The grid scrolls along.",
    },
    {
      id: "down",
      action: "Move down a row",
      keys: ["Enter"],
      hint: "On a button or link in a cell, it works that instead.",
    },
    {
      id: "enter",
      action: "Go into the cells",
      keys: ["Tab"],
      hint: "To the active cell, or the first. Again to leave.",
    },
    { id: "clear", action: "Clear the selection", keys: ["Escape"], hint: "The active cell too." },
  ],
  edit: [
    { id: "open", action: "Edit the cell", keys: ["F2"], hint: "If its column is editable." },
    {
      id: "type",
      action: "Replace the value",
      keys: ["Any character"],
      hint: "In text and number cells. Input methods work too.",
    },
    {
      id: "tick",
      action: "Tick or untick",
      keys: ["Space"],
      hint: "In checkbox cells. Elsewhere it types a space.",
    },
  ],
  editor: [
    { id: "save", action: "Save", keys: ["Enter"], hint: "An invalid value keeps it open." },
    {
      id: "leave",
      action: "Save and leave",
      keys: ["Tab"],
      hint: "Like a click outside. An invalid value stays, marked.",
    },
    { id: "cancel", action: "Close without saving", keys: ["Escape"] },
  ],
  clipboard: [
    { id: "copy", action: "Copy", keys: ["Ctrl/Cmd + C"], hint: "The selected cells." },
    { id: "cut", action: "Cut", keys: ["Ctrl/Cmd + X"], hint: "Clears only editable cells." },
    {
      id: "paste",
      action: "Paste",
      keys: ["Ctrl/Cmd + V"],
      hint: "From the top-left cell of the selection.",
    },
    { id: "undo", action: "Undo", keys: ["Ctrl/Cmd + Z"], hint: "An edit, cut, paste or fill." },
    { id: "redo", action: "Redo", keys: ["Ctrl/Cmd + Shift + Z", "Ctrl/Cmd + Y"] },
  ],
  header: [
    {
      id: "header",
      action: "Go to the headers",
      keys: ["Tab"],
      hint: "Every sort and menu button, before the cells.",
    },
    { id: "sort", action: "Change sorting", keys: ["Enter", "Space"], hint: "On the header text." },
    {
      id: "menu",
      action: "Open the column menu",
      keys: ["Enter", "Space"],
      hint: "On the three dots.",
    },
    { id: "apply", action: "Apply a filter or width", keys: ["Enter"], hint: "In its field." },
    {
      id: "close",
      action: "Close the menu",
      keys: ["Escape"],
      hint: "From All columns, it goes back first.",
    },
  ],
  drag: [
    {
      id: "drag",
      action: "Cancel the drag",
      keys: ["Escape"],
      hint: "A fill, a column move or a resize. Nothing changes.",
    },
  ],
} satisfies Record<string, Shortcut[]>;
