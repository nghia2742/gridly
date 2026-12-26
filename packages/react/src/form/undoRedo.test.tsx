// @vitest-environment jsdom

import { act, cleanup, render } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { Grid } from "../components/Grid.js";
import {
  cellAt,
  edit,
  latest,
  paste,
  productColumns,
  products,
  showForm,
  stubClipboard,
  undo,
} from "../testing/formGrid.js";
import { stubGridLayout } from "../testing/gridLayout.js";
import { useGridForm } from "./useGridForm.js";

beforeAll(stubGridLayout);
beforeEach(stubClipboard);
afterEach(cleanup);

/** Runs a form call inside `act` and returns what it returned. */
function run<T>(call: () => T): T {
  let result: T | undefined;
  act(() => {
    result = call();
  });
  return result as T;
}

const name = (row: number) => latest.form.data[row]?.name;

describe("form.undo and form.redo", () => {
  it("start with nothing to undo or redo", () => {
    showForm();
    expect(latest.form.canUndo).toBe(false);
    expect(latest.form.canRedo).toBe(false);
    expect(run(() => latest.form.undo())).toEqual({ status: "empty" });
    expect(run(() => latest.form.redo())).toEqual({ status: "empty" });
  });

  it("undo and redo an edit, and canUndo and canRedo follow", async () => {
    showForm();
    await edit(0, 0, "Avocado");
    expect(latest.form.canUndo).toBe(true);
    expect(latest.form.canRedo).toBe(false);

    let outcome;
    act(() => {
      outcome = latest.form.undo();
    });
    expect(outcome).toEqual({ status: "applied" });
    expect(name(0)).toBe("Apple");
    expect(latest.form.isDirty).toBe(false);
    expect(latest.form.canUndo).toBe(false);
    expect(latest.form.canRedo).toBe(true);

    act(() => {
      outcome = latest.form.redo();
    });
    expect(outcome).toEqual({ status: "applied" });
    expect(name(0)).toBe("Avocado");
    expect(latest.form.canUndo).toBe(true);
    expect(latest.form.canRedo).toBe(false);
  });

  it("undoes a paste as one step", async () => {
    showForm();
    await paste([0, 0], "Avocado\t7\nApricot\t8");
    act(() => {
      latest.form.undo();
    });
    expect(latest.form.data).toEqual(products);
  });

  it("shares one history with Ctrl+Z", async () => {
    showForm();
    await edit(0, 0, "Avocado");
    await edit(1, 0, "Blueberry");
    undo();
    expect(name(1)).toBe("Banana");
    expect(latest.form.canRedo).toBe(true);
    act(() => {
      latest.form.undo();
    });
    expect(name(0)).toBe("Apple");
    expect(latest.form.canUndo).toBe(false);
  });

  it("a new edit after an undo clears canRedo", async () => {
    showForm();
    await edit(0, 0, "Avocado");
    act(() => {
      latest.form.undo();
    });
    await edit(1, 0, "Blueberry");
    expect(latest.form.canRedo).toBe(false);
  });

  it("keeps the history through new rows, and skips a step that no longer fits", async () => {
    showForm();
    await edit(0, 0, "Avocado");
    act(() => latest.form.reset([...products]));
    expect(name(0)).toBe("Apple");
    expect(latest.form.canUndo).toBe(true);
    expect(run(() => latest.form.undo())).toEqual({ status: "empty" });
    expect(latest.form.canUndo).toBe(false);
  });

  it("reports a conflict when the rows changed, and drops that step", async () => {
    showForm();
    await edit(0, 0, "Avocado");
    // Another value than the step expects is somebody else's change.
    act(() =>
      latest.form.gridProps.onDataChange(
        latest.form.data.map((row, index) => (index === 0 ? { ...row, name: "Other" } : row)),
      ),
    );
    let outcome;
    act(() => {
      outcome = latest.form.undo();
    });
    expect(outcome).toEqual({ status: "conflict" });
    expect(name(0)).toBe("Other");
    expect(latest.form.canUndo).toBe(false);
  });

  it("reports unmounted without a grid", () => {
    function Bare() {
      latest.form = useGridForm({
        initialData: products,
        columns: productColumns,
        getRowId: (row) => row.id,
      });
      return null;
    }
    render(createElement(Bare));
    expect(run(() => latest.form.undo())).toEqual({ status: "unmounted" });
    expect(latest.form.canUndo).toBe(false);
  });

  it("redo reports a conflict too", async () => {
    showForm();
    await edit(0, 0, "Avocado");
    act(() => {
      latest.form.undo();
    });
    act(() =>
      latest.form.gridProps.onDataChange(
        latest.form.data.map((row, index) => (index === 0 ? { ...row, name: "Other" } : row)),
      ),
    );
    expect(run(() => latest.form.redo())).toEqual({ status: "conflict" });
    expect(latest.form.canRedo).toBe(false);
  });

  it("reports unmounted once the grid is gone", async () => {
    const view = showForm();
    await edit(0, 0, "Avocado");
    view.rerender(createElement("div"));
    expect(run(() => latest.form.undo())).toEqual({ status: "unmounted" });
  });

  it("works in the form that Grid runs for editable columns", async () => {
    let seen: typeof latest.form | undefined;
    render(
      createElement(Grid<(typeof products)[number]>, {
        data: products,
        columns: productColumns,
        getRowId: (row) => row.id,
        renderActions: (form) => {
          seen = form as typeof latest.form;
          return null;
        },
      }),
    );
    expect(seen?.canUndo).toBe(false);
    await edit(0, 0, "Avocado");
    expect(seen?.canUndo).toBe(true);
    expect(run(() => seen!.undo())).toEqual({ status: "applied" });
    expect(cellAt(0, 0).textContent).toBe("Apple");
    expect(seen?.canRedo).toBe(true);
  });
});
