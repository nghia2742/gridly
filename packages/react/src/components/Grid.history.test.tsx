// @vitest-environment jsdom

import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createElement, useState, type ComponentProps } from "react";
import { filterInput } from "../testing/columnMenu.js";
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

type User = { id: string; name: string; city: string };
const users: User[] = [
  { id: "u1", name: "Alpha", city: "Hue" },
  { id: "u2", name: "Beta", city: "Vinh" },
  { id: "u3", name: "Gamma", city: "Hoi An" },
];
const columns: GridColumnDef<User>[] = [
  { id: "name", header: "Name", editable: true, filterable: true },
  { id: "city", header: "City", editable: true },
];

let clipboardText = "";
beforeEach(() => {
  Object.defineProperty(navigator, "clipboard", {
    value: {
      writeText: () => Promise.resolve(),
      readText: () => Promise.resolve(clipboardText),
    },
    configurable: true,
  });
});
afterEach(cleanup);

let current: User[] = [];
let setUsers: (next: User[]) => void = () => undefined;
const accept = vi.fn<(next: User[]) => boolean>(() => true);

function show(props: Partial<ComponentProps<typeof Grid<User>>> = {}) {
  accept.mockReset().mockReturnValue(true);
  function Harness() {
    const [data, setData] = useState(users);
    current = data;
    setUsers = setData;
    return createElement(Grid<User>, {
      data,
      columns,
      getRowId: (row) => row.id,
      onDataChange: (next) => {
        if (accept(next)) setData(next);
      },
      ...props,
    });
  }
  render(createElement(Harness));
}

const cell = (text: string) => screen.getByText(text).closest("td") as HTMLElement;
const press = (key: string, extra: object = {}) =>
  fireEvent.keyDown(document.activeElement ?? document.body, { key, ctrlKey: true, ...extra });
const undo = () => press("z");
const redo = () => press("Z", { shiftKey: true });
const names = () => current.map((user) => user.name);

function edit(from: string, to: string) {
  fireEvent.mouseDown(cell(from));
  fireEvent.doubleClick(cell(from));
  const input = document.querySelector(".gridly-editor-input") as HTMLInputElement;
  fireEvent.change(input, { target: { value: to } });
  fireEvent.keyDown(input, { key: "Enter" });
  return waitFor(() => expect(screen.queryByText(to)).not.toBeNull());
}

function drag(from: string, to: string) {
  fireEvent.mouseDown(cell(from));
  fireEvent.mouseEnter(cell(to));
  fireEvent.mouseUp(cell(to));
}

describe("undo and redo", () => {
  it("reverses and reapplies one editor commit", async () => {
    show();
    await edit("Alpha", "Zed");
    undo();
    expect(current).toEqual(users);
    expect(cell("Alpha").className).toContain("gridly-cell-active");
    redo();
    expect(names()).toEqual(["Zed", "Beta", "Gamma"]);
    undo();
    press("y");
    expect(names()).toEqual(["Zed", "Beta", "Gamma"]);
  });

  it("reverses a whole cut in one step", async () => {
    show();
    drag("Alpha", "Vinh");
    press("x");
    await waitFor(() => expect(names()).toEqual(["", "", "Gamma"]));
    undo();
    expect(current).toEqual(users);
  });

  it("reverses a whole paste in one step", async () => {
    show();
    clipboardText = "A\tB\nC\tD";
    fireEvent.mouseDown(cell("Alpha"));
    press("v");
    await waitFor(() => expect(names()).toEqual(["A", "C", "Gamma"]));
    undo();
    expect(current).toEqual(users);
    redo();
    expect(current.slice(0, 2)).toEqual([
      { id: "u1", name: "A", city: "B" },
      { id: "u2", name: "C", city: "D" },
    ]);
  });

  it("drops the redo path after a new edit", async () => {
    show();
    await edit("Alpha", "One");
    undo();
    await edit("Beta", "Two");
    redo();
    expect(names()).toEqual(["Alpha", "Two", "Gamma"]);
  });

  it("changes the right cells while sorted, also without getRowId", async () => {
    show({ defaultSorting: [{ id: "name", desc: true }], getRowId: undefined as never });
    await edit("Gamma", "Aaa");
    await edit("Beta", "Bbb");
    undo();
    expect(names()).toEqual(["Alpha", "Beta", "Aaa"]);
    undo();
    expect(current).toEqual(users);
  });

  it("changes a row that a filter hides", async () => {
    show();
    await edit("Alpha", "Zed");
    fireEvent.change(filterInput(), { target: { value: "Beta" } });
    expect(screen.queryByText("Zed")).toBeNull();
    fireEvent.mouseDown(cell("Beta"));
    undo();
    expect(current).toEqual(users);
  });

  it("leaves the browser's text undo alone in the filter input and the editor", async () => {
    show();
    await edit("Alpha", "Zed");
    accept.mockClear();
    const filter = filterInput();
    expect(fireEvent.keyDown(filter, { key: "z", ctrlKey: true })).toBe(true);
    fireEvent.doubleClick(cell("Beta"));
    const input = document.querySelector(".gridly-editor-input") as HTMLElement;
    expect(fireEvent.keyDown(input, { key: "z", ctrlKey: true })).toBe(true);
    expect(accept).not.toHaveBeenCalled();
  });

  it("does nothing without history or without onDataChange", () => {
    show();
    fireEvent.mouseDown(cell("Alpha"));
    undo();
    redo();
    expect(accept).not.toHaveBeenCalled();
    expect(screen.queryByRole("alert")).toBeNull();
    cleanup();
    render(createElement(Grid<User>, { data: users, columns }));
    fireEvent.mouseDown(cell("Alpha"));
    expect(undo()).toBe(true);
  });

  it("skips an edit the consumer rejected", async () => {
    show();
    await edit("Alpha", "Zed");
    accept.mockReturnValueOnce(false);
    clipboardText = "Nope";
    fireEvent.mouseDown(cell("Beta"));
    accept.mockClear();
    press("v");
    await waitFor(() => expect(accept).toHaveBeenCalled());
    undo();
    expect(current).toEqual(users);
  });

  it("does not overwrite a value changed from outside", async () => {
    show();
    await edit("Alpha", "Zed");
    act(() => setUsers(current.map((u) => (u.id === "u1" ? { ...u, name: "Server" } : u))));
    fireEvent.mouseDown(cell("Beta"));
    undo();
    expect(screen.getByRole("alert").textContent).toMatch(/Undo unavailable/);
    expect(names()).toEqual(["Server", "Beta", "Gamma"]);
  });

  it("still undoes after the consumer replaces rows with equal values", async () => {
    show();
    await edit("Alpha", "Zed");
    act(() => setUsers(current.map((user) => ({ ...user }))));
    fireEvent.mouseDown(cell("Beta"));
    undo();
    expect(current).toEqual(users);
  });
});
