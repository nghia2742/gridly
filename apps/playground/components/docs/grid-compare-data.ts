/** The data of the Compare page. Change `checkedOn` when a library is read again. */
export const checkedOn = "26 December 2026";
/** Handsontable and the pasting rows were read later. */
export const pasteCheckedOn = "1 January 2027";

export type RivalId = "dice" | "gridcn" | "agCommunity" | "agEnterprise" | "datasheet" | "handsontable";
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
  {
    id: "handsontable",
    name: "Handsontable",
    chooseGridly: "You sell your product and want paste, fill and one save without a licence fee.",
    chooseIt: "You need formulas, merged cells or xlsx files, and can pay for a licence.",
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

/** Marks in the order Gridly, Dice UI, gridcn, AG Grid Community, AG Grid Enterprise, react-datasheet-grid, Handsontable. */
function feature(
  name: string,
  gridly: Cell,
  dice: Cell,
  gridcn: Cell,
  agCommunity: Cell,
  agEnterprise: Cell,
  datasheet: Cell,
  handsontable: Cell,
): Feature {
  return {
    name,
    cells: { gridly, dice, gridcn, agCommunity, agEnterprise, datasheet, handsontable },
  };
}

const addOn: Cell = ["yes", "add-on"];
const yourCode: Cell = ["partly", "your code"];
const findOnly: Cell = ["partly", "find only"];
const notStated: Cell = ["unknown", "not stated"];

export const featureGroups: ReadonlyArray<{ title: string; features: readonly Feature[] }> = [
  {
    title: "Edit like a spreadsheet",
    features: [
      feature("Paste from Excel", "yes", "yes", "yes", "no", "yes", "yes", "yes"),
      feature("Select a range of cells", "yes", "yes", "yes", "no", "yes", "yes", "yes"),
      feature("Drag to fill", "yes", "no", addOn, "no", "yes", "yes", "yes"),
      feature("Undo and redo", "yes", "yes", addOn, "yes", "yes", "no", "yes"),
      feature("Find and replace", "yes", findOnly, addOn, "no", findOnly, "no", findOnly),
      feature("Date cells", "yes", "yes", "yes", "yes", "yes", "yes", "yes"),
      feature("Add and delete rows", "yes", "yes", "yes", yourCode, yourCode, "yes", "yes"),
    ],
  },
  {
    title: "Paste messy data",
    features: [
      feature("Merged cells fill every row", "yes", notStated, notStated, "no", "no", "no", "no"),
      feature(
        "Reads 1.234,56 by locale",
        "yes",
        "yes",
        notStated,
        "no",
        yourCode,
        "no",
        "yes",
      ),
      feature(
        "A wrong value stays, with its reason",
        "yes",
        ["partly", "skips it"],
        notStated,
        "no",
        notStated,
        "no",
        ["partly", "no reason"],
      ),
    ],
  },
  {
    title: "Check and save",
    features: [
      feature("Validation rules", "yes", yourCode, "yes", "yes", "yes", "no", "yes"),
      feature("Async checks, such as “name is taken”", "yes", yourCode, "yes", "no", "no", "no", "yes"),
      feature("One save for all edits", "yes", "no", "no", "no", ["yes", "by API"], "no", yourCode),
    ],
  },
  {
    title: "Work with the data",
    features: [
      feature("Sort and filter", "yes", "yes", "yes", "yes", "yes", "no", "yes"),
      feature("Resize, pin and reorder columns", "yes", "yes", "yes", "yes", "yes", "no", "yes"),
      feature("Export to CSV", "yes", "no", addOn, "yes", "yes", "no", "yes"),
      feature("Group rows", "no", "no", "yes", "no", "yes", "no", ["partly", "nested rows"]),
      feature("Pivot tables", "no", "no", "yes", "no", "yes", "no", "no"),
    ],
  },
  {
    title: "Fit your project",
    features: [
      feature("Free for commercial use", "yes", "yes", "yes", "yes", "no", "yes", "no"),
      feature("Works without Tailwind", "yes", "no", "no", "yes", "yes", "yes", "yes"),
      feature("Works with React 18", "yes", ["unknown", "not stated"], "no", "yes", "yes", "yes", "yes"),
    ],
  },
];
