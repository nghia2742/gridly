import type { ColDef, GridApi } from "ag-grid-community";
import { AgGridReact } from "../ag-grid.js";
import { columnId, COLUMN_WIDTH, isNumberColumn, ROW_HEIGHT, type Row } from "../data.js";
import { waitFor } from "../measure.js";
import { query, typeInto, type Adapter, type Setup } from "./types.js";

/** AG Grid Community with its default theme, driven through its API: the most direct way. */
export default (setup: Setup): Adapter => {
  const columnDefs: ColDef<Row>[] = Array.from({ length: setup.columns }, (_, column) => ({
    field: columnId(column),
    headerName: `Column ${column}`,
    width: COLUMN_WIDTH,
    editable: setup.form,
    sortable: true,
    filter: isNumberColumn(column) ? "agNumberColumnFilter" : "agTextColumnFilter",
    cellDataType: isNumberColumn(column) ? "number" : "text",
  }));
  let api: GridApi<Row>;
  const editor = () => query<HTMLInputElement>(".ag-cell-inline-editing input");

  return {
    element: (
      <AgGridReact<Row>
        rowData={setup.rows}
        columnDefs={columnDefs}
        getRowId={({ data }) => data.id}
        rowHeight={ROW_HEIGHT}
        headerHeight={ROW_HEIGHT}
        // Rows that fade out keep their `row-index` for a while, and Gridly animates nothing.
        animateRows={false}
        onGridReady={(event) => {
          api = event.api;
        }}
      />
    ),
    cell: (row, column) =>
      query(`.ag-row[row-index="${row}"] .ag-cell[col-id="${columnId(column)}"]`),
    rowCount: () => api?.getDisplayedRowCount(),
    // Whichever element AG scrolls vertically in this version.
    scroller: () =>
      [...document.querySelectorAll<HTMLElement>("#root *")].find(
        (element) =>
          element.scrollHeight > element.clientHeight + 100 &&
          /auto|scroll/.test(getComputedStyle(element).overflowY),
      )!,
    bodyTop: () => query(".ag-header")!.getBoundingClientRect().bottom,
    rowElements: () => [...document.querySelectorAll<HTMLElement>(".ag-row")],
    sort: (column) =>
      api.applyColumnState({
        state: [{ colId: columnId(column), sort: "asc" }],
        defaultState: { sort: null },
      }),
    filter: (column, text) =>
      api.setFilterModel({
        [columnId(column)]: { filterType: "text", type: "contains", filter: text },
      }),
    clearFilter: () => api.setFilterModel(null),
    jumpToRow: (row) => api.ensureIndexVisible(row, "bottom"),
    openEditor: async (row, column, value) => {
      api.startEditingCell({ rowIndex: row, colKey: columnId(column) });
      await waitFor(() => editor() !== null, "editor opened");
      typeInto(editor()!, value);
    },
    commitEdit: () => api.stopEditing(),
  };
};
