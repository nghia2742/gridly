// @vitest-environment jsdom

import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createElement, useState } from "react";
import { z } from "zod";
import { GridCore as Grid } from "./GridCore.js";
import type { GridColumnDef } from "./types.js";

beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, "clientHeight", {
    get: () => 400,
    configurable: true,
  });
  Object.defineProperty(HTMLElement.prototype, "clientWidth", {
    get: () => 800,
    configurable: true,
  });
});

type User = { id: string; name: string; age: number; city: string };

const users: User[] = [
  { id: "u1", name: "Alpha", age: 30, city: "Hue" },
  { id: "u2", name: "Beta", age: 41, city: "Vinh" },
  { id: "u3", name: "Gamma", age: 25, city: "Hoi An" },
];

const name: GridColumnDef<User> = { id: "name", header: "Name", editable: true };
const age: GridColumnDef<User> = { id: "age", header: "Age", editable: true };
const city: GridColumnDef<User> = { id: "city", header: "City", editable: true };
const readOnlyAge: GridColumnDef<User> = { id: "age", header: "Age" };

let clipboardText = "";
const writeText = vi.fn<(text: string) => Promise<void>>(() => Promise.resolve());
const onDataChange = vi.fn<(next: User[]) => void>();

beforeEach(() => {
  writeText.mockClear();
  onDataChange.mockClear();
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText, readText: () => Promise.resolve(clipboardText) },
    configurable: true,
  });
});
afterEach(cleanup);

function show(columns: GridColumnDef<User>[]) {
  render(createElement(Grid<User>, { data: users, columns, getRowId: (r) => r.id, onDataChange }));
}

function cell(text: string): HTMLElement {
  return screen.getByText(text).closest("td") as HTMLElement;
}

function drag(from: string, to: string) {
  fireEvent.mouseDown(cell(from));
  fireEvent.mouseEnter(cell(to));
  fireEvent.mouseUp(cell(to));
}

function shortcut(key: string, extra: Record<string, unknown> = {}) {
  return fireEvent.keyDown(document.activeElement ?? document.body, {
    key,
    ctrlKey: true,
    ...extra,
  });
}

function paste(text: string) {
  clipboardText = text;
  shortcut("v");
}

async function expectAlert(text: string | RegExp) {
  await waitFor(() => expect(screen.getByRole("alert").textContent).toMatch(text));
  expect(onDataChange).not.toHaveBeenCalled();
}

async function committed(): Promise<User[]> {
  await waitFor(() => expect(onDataChange).toHaveBeenCalledTimes(1));
  return onDataChange.mock.calls[0]?.[0] as User[];
}

describe("cut", () => {
  it("copies the whole range but keeps read-only cells", async () => {
    show([name, readOnlyAge, city]);
    drag("Alpha", "Vinh");
    shortcut("x");
    expect(await committed()).toEqual([
      { id: "u1", name: "", age: 30, city: "" },
      { id: "u2", name: "", age: 41, city: "" },
      users[2],
    ]);
    expect(writeText).toHaveBeenCalledWith("Alpha\t30\tHue\nBeta\t41\tVinh");
  });

  it("is rejected without touching the clipboard when every cell is read-only", async () => {
    show([name, readOnlyAge]);
    drag("30", "41");
    shortcut("x");
    await expectAlert(/read-only/);
    expect(writeText).not.toHaveBeenCalled();
  });

  it("is rejected as a whole when clearing one cell fails validation", async () => {
    show([name, { ...city, schema: z.string().min(1, "City is required") }]);
    drag("Alpha", "Hue");
    shortcut("x");
    await expectAlert("Cut rejected: City is required");
    expect(writeText).not.toHaveBeenCalled();
  });

  it("treats a column holding numbers as a number column", async () => {
    show([name, age]);
    drag("Alpha", "30");
    shortcut("x");
    await expectAlert(/Cut rejected/);
  });
});

describe("paste", () => {
  it("skips read-only columns and keeps the rest aligned", async () => {
    show([name, readOnlyAge, city]);
    drag("Alpha", "Alpha");
    paste("X\tnot a number\tHanoi");
    expect((await committed())[0]).toEqual({ id: "u1", name: "X", age: 30, city: "Hanoi" });
  });

  it("is rejected when every target is read-only", async () => {
    show([name, readOnlyAge]);
    drag("30", "30");
    paste("5");
    await expectAlert(/read-only/);
  });

  it("starts at the top-left cell of a range dragged upwards", async () => {
    show([name, city]);
    drag("Hoi An", "Beta");
    paste("X\tY");
    const next = await committed();
    expect(next[1]).toMatchObject({ name: "X", city: "Y" });
    expect(next[2]).toEqual(users[2]);
  });

  it("starts at the active cell when nothing is selected", async () => {
    render(
      createElement(Grid<User>, {
        data: users,
        columns: [name],
        getRowId: (row) => row.id,
        defaultActiveCell: { rowId: "u2", columnId: "name" },
        onDataChange,
      }),
    );
    act(() => cell("Beta").focus());
    paste("X");
    expect((await committed()).map((row) => row.name)).toEqual(["Alpha", "X", "Gamma"]);
  });

  it.each(["abc", " ", "\u00a0"])("rejects %j in a column holding numbers", async (text) => {
    show([name, age]);
    drag("30", "30");
    paste(text);
    await expectAlert(/invalid number/);
  });

  it("stores a number in a column holding numbers", async () => {
    show([name, age]);
    drag("30", "30");
    paste("7");
    expect((await committed())[0]?.age).toBe(7);
  });

  it("follows focus to a control in another cell", async () => {
    const button: GridColumnDef<User> = {
      ...name,
      cell: ({ value }) => createElement("button", null, String(value)),
    };
    show([button]);
    drag("Alpha", "Alpha");
    act(() => screen.getByRole("button", { name: "Beta" }).focus());
    paste("X");
    expect((await committed()).map((row) => row.name)).toEqual(["Alpha", "X", "Gamma"]);
  });
});

describe("after a cut or paste", () => {
  it("pastes back where a Shift+click range was cut", async () => {
    function Editable() {
      const [data, setData] = useState(users);
      return createElement(Grid<User>, {
        data,
        columns: [name],
        getRowId: (row) => row.id,
        onDataChange: (next) => {
          onDataChange(next);
          setData(next);
        },
      });
    }
    render(createElement(Editable));
    fireEvent.mouseDown(cell("Alpha"));
    fireEvent.mouseDown(cell("Beta"), { shiftKey: true });
    shortcut("x");
    expect((await committed()).map((row) => row.name)).toEqual(["", "", "Gamma"]);
    await waitFor(() =>
      expect(document.activeElement?.closest("tr")?.getAttribute("aria-rowindex")).toBe("2"),
    );
    onDataChange.mockClear();
    paste("Alpha\nBeta");
    expect((await committed()).map((row) => row.name)).toEqual(["Alpha", "Beta", "Gamma"]);
  });

  it("ignores a range that was deselected with Ctrl+click", async () => {
    show([name]);
    fireEvent.mouseDown(cell("Alpha"));
    fireEvent.mouseDown(cell("Gamma"), { ctrlKey: true });
    fireEvent.mouseDown(cell("Gamma"), { ctrlKey: true });
    paste("X");
    expect((await committed()).map((row) => row.name)).toEqual(["X", "Beta", "Gamma"]);
  });
});

describe("shortcuts with Caps Lock", () => {
  it("copies, cuts and pastes when the key is reported in upper case", async () => {
    show([name]);
    drag("Alpha", "Alpha");
    shortcut("C");
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    shortcut("X");
    expect((await committed())[0]?.name).toBe("");
    onDataChange.mockClear();
    clipboardText = "X";
    shortcut("V");
    expect((await committed())[0]?.name).toBe("X");
  });

  it("leaves Ctrl+Shift+C to the browser", () => {
    show([name]);
    drag("Alpha", "Alpha");
    expect(shortcut("C", { shiftKey: true })).toBe(true);
    expect(writeText).not.toHaveBeenCalled();
  });
});
