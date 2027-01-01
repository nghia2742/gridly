// @vitest-environment jsdom
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { Grid } from "./Grid.js";

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(600);
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(800);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const rows = [1, 2, 3].map((id) => ({ id: String(id), city: "", name: "" }));
const columns = [
  { id: "city", header: "City", editable: true },
  { id: "name", header: "Name", editable: true },
];

async function paste(text: string, html = "", props: { pasteMerged?: "first" } = {}) {
  render(<Grid data={rows} columns={columns} getRowId={(row) => row.id} {...props} />);
  const cell = () => [...document.querySelectorAll<HTMLElement>("tbody td.gridly-cell")];
  await act(async () => {
    fireEvent.mouseDown(cell()[0]!, { button: 0 });
    cell()[0]!.focus();
  });
  await act(async () => {
    fireEvent.paste(cell()[0]!, {
      clipboardData: { getData: (type: string) => (type === "text/html" ? html : text) },
    });
  });
  return cell().map((td) => td.textContent);
}

// As Excel writes two rows of one city merged, then another city.
const text = "Huế\tAn\n\tBình\nĐà Nẵng\tChi";
const html = `<table><tr><td rowspan=2>Huế</td><td>An</td></tr>
  <tr><td>Bình</td></tr><tr><td>Đà Nẵng</td><td>Chi</td></tr></table>`;

test("every row of a merged cell gets its value", async () => {
  expect(await paste(text, html)).toEqual(["Huế", "An", "Huế", "Bình", "Đà Nẵng", "Chi"]);
  expect(document.body.textContent).toContain("1 cell filled from merged cells");
});

test('pasteMerged="first" leaves the other places empty', async () => {
  expect(await paste(text, html, { pasteMerged: "first" })).toEqual([
    "Huế",
    "An",
    "",
    "Bình",
    "Đà Nẵng",
    "Chi",
  ]);
});

test("HTML that does not match the text is not used", async () => {
  expect((await paste("a\tb\nc\td", html))[2]).toBe("c");
});

test("a first row that names the columns is left out, and said so", async () => {
  expect(await paste("city\tNAME\nHuế\tAn")).toEqual(["Huế", "An", "", "", "", ""]);
  expect(document.body.textContent).toContain("The header row was left out");
});

test("a header alone, or a row that only partly matches, is pasted", async () => {
  expect((await paste("City\tName")).slice(0, 2)).toEqual(["City", "Name"]);
  cleanup();
  expect((await paste("City\tAn\nHuế\tBình")).slice(0, 2)).toEqual(["City", "An"]);
});

const bar = () => document.querySelector(".gridly-paste-bar");

test("a clean paste shows no bar", async () => {
  await paste("Huế\tAn");
  expect(bar()).toBeNull();
});

test("the bar says what was left out, and undo takes the paste back", async () => {
  await paste("a\tb\tc\nd\te\tf\ng\th\ti\nj\tk\tl");
  expect(bar()!.textContent).toContain("Pasted 6 cells · 1 row left out · 1 column left out");
  await act(async () => {
    fireEvent.click(document.querySelector(".gridly-paste-bar-button")!);
  });
  expect(bar()).toBeNull();
  expect(document.querySelector("tbody td.gridly-cell")!.textContent).toBe("");
});

test("the bar counts the errors of the paste", async () => {
  const data = [{ id: "1", qty: 0 }];
  render(
    <Grid
      data={data}
      columns={[{ id: "qty", editable: true, editor: "number" }]}
      getRowId={(row) => row.id}
    />,
  );
  const cell = () => document.querySelector<HTMLElement>("tbody td.gridly-cell")!;
  await act(async () => {
    fireEvent.mouseDown(cell(), { button: 0 });
    cell().focus();
  });
  await act(async () => {
    fireEvent.paste(cell(), { clipboardData: { getData: () => "many" } });
  });
  expect(bar()!.textContent).toContain("Pasted 1 cell · 1 has an error");
  expect(bar()!.textContent).toContain("Next error");
});

test("a paste that changes nothing offers no undo", async () => {
  await paste("a\tb");
  cleanup();
  const data = [{ id: "1", city: "Huế" }];
  render(<Grid data={data} columns={[columns[0]!]} getRowId={(row) => row.id} />);
  const cell = () => document.querySelector<HTMLElement>("tbody td.gridly-cell")!;
  await act(async () => {
    fireEvent.mouseDown(cell(), { button: 0 });
    cell().focus();
  });
  await act(async () => {
    fireEvent.paste(cell(), { clipboardData: { getData: () => "Huế\nlost" } });
  });
  expect(bar()!.textContent).toContain("1 row left out");
  expect(bar()!.textContent).not.toContain("Undo paste");
});

test("Next error goes on to the error after one that was fixed", async () => {
  const data = [1, 2, 3].map((id) => ({ id: String(id), qty: 0 }));
  render(
    <Grid
      data={data}
      columns={[{ id: "qty", editable: true, editor: "number" }]}
      getRowId={(row) => row.id}
    />,
  );
  const cells = () => [...document.querySelectorAll<HTMLElement>("tbody td.gridly-cell")];
  await act(async () => {
    fireEvent.mouseDown(cells()[0]!, { button: 0 });
    cells()[0]!.focus();
  });
  await act(async () => {
    fireEvent.paste(cells()[0]!, { clipboardData: { getData: () => "x\ny\nz" } });
  });
  const nextError = () =>
    act(async () => {
      fireEvent.click(document.querySelector(".gridly-paste-bar-button")!);
    });
  await nextError();
  expect(document.activeElement).toBe(cells()[0]);
  await act(async () => {
    fireEvent.keyDown(cells()[0]!, { key: "Delete" });
  });
  await nextError();
  expect(document.activeElement).toBe(cells()[1]);
});
