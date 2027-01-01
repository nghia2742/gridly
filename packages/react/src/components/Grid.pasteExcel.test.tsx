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
