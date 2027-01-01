// @vitest-environment jsdom
import { cleanup, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { importCsv, exportCsv } from "../csv/csv.js";
import { useGridForm } from "../form/useGridForm.js";
import { Grid } from "./Grid.js";

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(600);
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(800);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const format = { style: "decimal" } as const;
const columns = [
  { id: "a", editor: "number", format },
  { id: "b", editor: "number", format, locale: "en-US" },
] as const;
const rows = [{ id: "1", a: 1234.5, b: 6789.5 }];

test("the table's locale applies to columns without one of their own", () => {
  render(<Grid data={rows} columns={[...columns]} getRowId={(row) => row.id} locale="vi-VN" />);
  expect(screen.getByText("1.234,5")).toBeTruthy();
  expect(screen.getByText("6,789.5")).toBeTruthy();
});

test("useGridForm and CSV take the same locale", () => {
  const { result } = renderHook(() =>
    useGridForm({
      initialData: rows,
      columns: [...columns],
      getRowId: (row) => row.id,
      locale: "vi-VN",
    }),
  );
  expect(result.current.gridProps.columns.map((column) => column.locale)).toEqual([
    "vi-VN",
    "en-US",
  ]);
  const csv = exportCsv(rows, columns, { locale: "vi-VN", includeHeader: false });
  expect(csv).toContain("1234,5");
  expect(importCsv(csv, columns, { locale: "vi-VN" }).rows![0]).toMatchObject({ a: 1234.5 });
});
