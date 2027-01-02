export interface Shortcut {
  id: string;
  /** What it does, in a few words. */
  action: string;
  /** Combinations as `Keys` takes them; any one of them works. */
  keys: string[];
  hint?: string;
}

/** Shown on /docs/keyboard; the grids on that page tick off the ones the reader presses. */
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
      id: "jump",
      action: "Go to the edge",
      keys: ["Ctrl/Cmd + Arrow keys"],
      hint: "The last cell that way. It does not stop at empty cells.",
    },
    {
      id: "ends",
      action: "First or last column",
      keys: ["Home", "End"],
      hint: "Fn + ← or → on a Mac laptop. With Shift, selects up to there.",
    },
    {
      id: "corners",
      action: "First or last cell",
      keys: ["Ctrl/Cmd + Home", "Ctrl/Cmd + End"],
    },
    {
      id: "page",
      action: "Move one screen",
      keys: ["Page Up", "Page Down"],
      hint: "Fn + ↑ or ↓ on a Mac laptop.",
    },
    {
      id: "all",
      action: "Select all cells",
      keys: ["Ctrl/Cmd + A"],
      hint: "Of the rows and columns that are shown.",
    },
    {
      id: "row",
      action: "Select the row",
      keys: ["Shift + Space"],
      hint: "If the grid has row checkboxes.",
    },
    {
      id: "down",
      action: "Move down a row",
      keys: ["Enter"],
      hint: "With Shift, up. On a button or link in a cell, it works that instead.",
    },
    {
      id: "enter",
      action: "Go into the cells",
      keys: ["Tab"],
      hint: "To the active cell, or the first.",
    },
    {
      id: "across",
      action: "Move to the next cell",
      keys: ["Tab"],
      hint: "With Shift, back. After the last column, the next row. Escape, then Tab leaves.",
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
    {
      id: "empty",
      action: "Empty the cells",
      keys: ["Delete", "Backspace"],
      hint: "All selected cells. Locked ones stay.",
    },
    {
      id: "rowMenu",
      action: "Open the right-click menu",
      keys: ["Shift + F10"],
      hint: "If rows can be added. Arrows move in it. The menu key works too.",
    },
    {
      id: "link",
      action: "Open the address or the file",
      keys: ["Ctrl/Cmd + Enter"],
      hint: "On a link or email cell; a file cell shows its preview.",
    },
  ],
  editor: [
    {
      id: "save",
      action: "Save and move down",
      keys: ["Enter"],
      hint: "With Shift, up. An invalid value keeps it open.",
    },
    {
      id: "leave",
      action: "Save and move right",
      keys: ["Tab"],
      hint: "With Shift, left. An invalid value is kept, marked.",
    },
    { id: "cancel", action: "Close without saving", keys: ["Escape"] },
    {
      id: "newline",
      action: "Start a new line",
      keys: ["Alt + Enter", "Shift + Enter"],
      hint: "In a long text cell.",
    },
  ],
  list: [
    { id: "option", action: "Highlight a choice", keys: ["↑", "↓"] },
    { id: "optionPage", action: "Skip through choices", keys: ["Page Up", "Page Down"] },
    {
      id: "optionTick",
      action: "Tick or untick a choice",
      keys: ["Space"],
      hint: "When several can be chosen, before you type to search.",
    },
    {
      id: "optionDone",
      action: "Choose and save",
      keys: ["Enter"],
      hint: "Then moves down. While searching with several choices, it ticks the match.",
    },
  ],
  clipboard: [
    { id: "copy", action: "Copy", keys: ["Ctrl/Cmd + C"], hint: "The selected cells." },
    { id: "cut", action: "Cut", keys: ["Ctrl/Cmd + X"], hint: "Clears only editable cells." },
    {
      id: "paste",
      action: "Paste",
      keys: ["Ctrl/Cmd + V"],
      hint: "From the top-left cell. One value fills the whole selection.",
    },
    { id: "undo", action: "Undo", keys: ["Ctrl/Cmd + Z"], hint: "Any change to cells or rows." },
    { id: "redo", action: "Redo", keys: ["Ctrl/Cmd + Shift + Z", "Ctrl/Cmd + Y"] },
  ],
  find: [
    { id: "find", action: "Find and replace", keys: ["Ctrl/Cmd + F"] },
    { id: "next", action: "Next match", keys: ["Enter"], hint: "In the Find field." },
    { id: "previous", action: "Previous match", keys: ["Shift + Enter"] },
    { id: "closeFind", action: "Close find", keys: ["Escape"], hint: "Back to the cell." },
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
      id: "sortMore",
      action: "Sort by one more column",
      keys: ["Shift + Enter"],
      hint: "On the header text. Or Shift and a click.",
    },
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
