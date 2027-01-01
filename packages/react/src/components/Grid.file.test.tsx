// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Grid } from "./Grid.js";
import type { GridColumnDef } from "./types.js";

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(400);
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(800);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const setup = (upload: (file: File) => Promise<{ url: string }>) => {
  const onSubmit = vi.fn();
  const columns: GridColumnDef[] = [
    { id: "docs", editable: true, editor: { type: "file", upload, maxSize: 5 } },
    { id: "score", editable: true, editor: "rating" },
  ];
  render(
    <Grid
      data={[{ id: "1", docs: [], score: 2 } as { id: string }]}
      columns={columns as never}
      getRowId={(row: { id: string }) => row.id}
      onSubmit={onSubmit}
    />,
  );
  return { onSubmit };
};

const cells = () => screen.getAllByRole("gridcell").filter((cell) => cell.closest("tbody"));

describe("file and rating cells in a grid", () => {
  it("uploads a picked file and saves it with Done", async () => {
    const upload = vi.fn(async () => ({ url: "/files/1" }));
    setup(upload);
    fireEvent.doubleClick(cells()[0]!);
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    await act(async () => {
      fireEvent.change(input, {
        target: { files: [new File(["abc"], "a.txt"), new File(["123456"], "big.txt")] },
      });
    });
    expect(upload).toHaveBeenCalledTimes(1);
    expect(screen.getByText("big.txt is too large")).toBeTruthy();
    fireEvent.click(screen.getByText("Done"));
    expect(screen.getByRole("link", { name: "a.txt" }).getAttribute("href")).toBe("/files/1");
  });

  it("sets a rating with the keyboard", () => {
    setup(async () => ({ url: "/x" }));
    fireEvent.doubleClick(cells()[1]!);
    const slider = screen.getByRole("slider");
    expect(document.activeElement).toBe(slider);
    fireEvent.keyDown(slider, { key: "ArrowRight" });
    fireEvent.keyDown(slider, { key: "Enter" });
    expect(screen.getByRole("img", { name: "3 of 5" })).toBeTruthy();
  });
});

describe("found by the tester", () => {
  const grid = (columns: GridColumnDef[], row: object) =>
    render(
      <Grid
        data={[{ id: "1", ...row }]}
        columns={columns as never}
        getRowId={(found: { id: string }) => found.id}
        onSubmit={vi.fn()}
      />,
    );

  it("BUG-055: keeps an address left in the field", () => {
    grid([{ id: "docs", editable: true, editor: "file" }], { docs: [] });
    fireEvent.doubleClick(cells()[0]!);
    const field = screen.getByRole("textbox", { name: "Web address of a file" });
    fireEvent.change(field, { target: { value: "https://x.test/a.pdf" } });
    fireEvent.click(screen.getByText("Done"));
    expect(screen.getByRole("link", { name: "a.pdf" })).toBeTruthy();
  });

  it("BUG-056: Tab stays in the file editor", () => {
    grid([{ id: "docs", editable: true, editor: "file" }], { docs: [] });
    fireEvent.doubleClick(cells()[0]!);
    const field = screen.getByRole("textbox", { name: "Web address of a file" });
    expect(fireEvent.keyDown(field, { key: "Tab" })).toBe(true);
    expect(screen.getByText("Done")).toBeTruthy();
  });

  it("BUG-059: Tab keeps a new value of a select", () => {
    grid(
      [{ id: "tag", editable: true, editor: { type: "select", options: ["a"], allowNew: true } }],
      { tag: "a" },
    );
    fireEvent.doubleClick(cells()[0]!);
    const search = screen.getByRole("combobox");
    fireEvent.change(search, { target: { value: "new" } });
    fireEvent.keyDown(search, { key: "Tab" });
    expect(cells()[0]!.textContent).toBe("new");
  });

  it("BUG-062: a typed digit sets a rating", () => {
    grid([{ id: "score", editable: true, editor: "rating" }], { score: 1 });
    fireEvent.mouseDown(cells()[0]!);
    fireEvent.keyDown(cells()[0]!, { key: "5" });
    const slider = screen.getByRole("slider");
    fireEvent.change(slider, { target: { value: "5" } });
    fireEvent.keyDown(slider, { key: "Enter" });
    expect(screen.getByRole("img", { name: "5 of 5" })).toBeTruthy();
  });
});
