/** The data of the Compare page. Change `checkedOn` when a library is read again. */
export const checkedOn = "26 December 2026";

export type RivalId = "dice" | "gridcn" | "agCommunity" | "agEnterprise" | "datasheet";
export type GridId = "gridly" | RivalId;
export type Mark = "yes" | "no" | "partly" | "unknown";

export interface Rival {
  id: RivalId;
  name: string;
  chooseGridly: string;
  chooseIt: string;
}

/** In the order of the picker and the columns. */
export const rivals: readonly Rival[] = [
  {
    id: "dice",
    name: "Dice UI",
    chooseGridly: "Users edit a whole table, fix the errors, then save once.",
    chooseIt: "You use shadcn/ui and want the grid’s code, with file cells, inside your project.",
  },
  {
    id: "gridcn",
    name: "gridcn",
    chooseGridly: "Edits should wait for one save, or your app has no Tailwind.",
    chooseIt: "You need row groups, pivots or cell comments, on shadcn/ui with Base UI.",
  },
  {
    id: "agCommunity",
    name: "AG Grid Community",
    chooseGridly: "Users paste from Excel, select ranges and drag to fill.",
    chooseIt: "You mostly show data, and people edit one cell at a time.",
  },
  {
    id: "agEnterprise",
    name: "AG Grid Enterprise",
    chooseGridly: "You want paste, fill and one save without buying a licence.",
    chooseIt: "You need pivots, charts, Excel export or paid support.",
  },
  {
    id: "datasheet",
    name: "react-datasheet-grid",
    chooseGridly: "You need validation, undo, sorting and filters.",
    chooseIt: "You want a small spreadsheet input that updates your state on every edit.",
  },
];

/** A mark, with a short note where the mark alone would mislead. */
export type Cell = Mark | readonly [Mark, note: string];

export const markOf = (cell: Cell): Mark => (typeof cell === "string" ? cell : cell[0]);
export const noteOf = (cell: Cell): string | undefined =>
  typeof cell === "string" ? undefined : cell[1];

export interface Feature {
  name: string;
  cells: Record<GridId, Cell>;
}

/** Marks in the order Gridly, Dice UI, gridcn, AG Grid Community, AG Grid Enterprise, react-datasheet-grid. */
function feature(
  name: string,
  gridly: Cell,
  dice: Cell,
  gridcn: Cell,
  agCommunity: Cell,
  agEnterprise: Cell,
  datasheet: Cell,
): Feature {
  return { name, cells: { gridly, dice, gridcn, agCommunity, agEnterprise, datasheet } };
}

const addOn: Cell = ["yes", "add-on"];
const yourCode: Cell = ["partly", "your code"];
const findOnly: Cell = ["partly", "find only"];

export const featureGroups: ReadonlyArray<{ title: string; features: readonly Feature[] }> = [
  {
    title: "Edit like a spreadsheet",
    features: [
      feature("Paste from Excel", "yes", "yes", "yes", "no", "yes", "yes"),
      feature("Select a range of cells", "yes", "yes", "yes", "no", "yes", "yes"),
      feature("Drag to fill", "yes", "no", addOn, "no", "yes", "yes"),
      feature("Undo and redo", "yes", "yes", addOn, "yes", "yes", "no"),
      feature("Find and replace", "yes", findOnly, addOn, "no", findOnly, "no"),
      feature("Date cells", "yes", "yes", "yes", "yes", "yes", "yes"),
      feature("Add and delete rows", "yes", "yes", "yes", yourCode, yourCode, "yes"),
    ],
  },
  {
    title: "Check and save",
    features: [
      feature("Validation rules", "yes", yourCode, "yes", "yes", "yes", "no"),
      feature("Async checks, such as “name is taken”", "yes", yourCode, "yes", "no", "no", "no"),
      feature("One save for all edits", "yes", "no", "no", "no", ["yes", "by API"], "no"),
    ],
  },
  {
    title: "Work with the data",
    features: [
      feature("Sort and filter", "yes", "yes", "yes", "yes", "yes", "no"),
      feature("Resize, pin and reorder columns", "yes", "yes", "yes", "yes", "yes", "no"),
      feature("Export to CSV", "yes", "no", addOn, "yes", "yes", "no"),
      feature("Group rows", "no", "no", "yes", "no", "yes", "no"),
      feature("Pivot tables", "no", "no", "yes", "no", "yes", "no"),
    ],
  },
  {
    title: "Fit your project",
    features: [
      feature("Free for commercial use", "yes", "yes", "yes", "yes", "no", "yes"),
      feature("Works without Tailwind", "yes", "no", "no", "yes", "yes", "yes"),
      feature("Works with React 18", "yes", ["unknown", "not stated"], "no", "yes", "yes", "yes"),
    ],
  },
];
