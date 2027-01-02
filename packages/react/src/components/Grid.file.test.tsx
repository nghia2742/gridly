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

describe("found by the tester, second round", () => {
  const grid = (columns: GridColumnDef[], row: object) =>
    render(
      <Grid
        data={[{ id: "1", ...row }]}
        columns={columns as never}
        getRowId={(found: { id: string }) => found.id}
        onSubmit={vi.fn()}
      />,
    );
  const files: GridColumnDef = { id: "docs", editable: true, editor: "file" };
  const address = () => screen.getByRole("textbox", { name: "Web address of a file" });

  it("BUG-066: keeps a wrong address in sight", () => {
    grid([files], { docs: [] });
    fireEvent.doubleClick(cells()[0]!);
    fireEvent.change(address(), { target: { value: "report.pdf" } });
    act(() => address().blur());
    expect(cells()[0]!.textContent).toContain("report.pdf");
    expect(cells()[0]!.getAttribute("aria-invalid")).toBe("true");
    expect(cells()[0]!.querySelector("a")).toBeNull();
  });

  it("BUG-067: Tab past the last control is the grid's", () => {
    grid([files], { docs: [] });
    fireEvent.doubleClick(cells()[0]!);
    // `false`: the grid took the key.
    expect(fireEvent.keyDown(screen.getByText("Done"), { key: "Tab" })).toBe(false);
  });

  it("BUG-068: removing a file keeps the focus in the editor", () => {
    grid([files], { docs: [{ name: "a", url: "/a" }] });
    fireEvent.doubleClick(cells()[0]!);
    const remove = screen.getByRole("button", { name: "Remove a" });
    remove.focus();
    fireEvent.click(remove);
    expect(document.activeElement).toBe(address());
  });

  it("BUG-069: types a rating above 9", () => {
    grid([{ id: "score", editable: true, editor: { type: "rating", max: 100 } }], { score: 1 });
    fireEvent.doubleClick(cells()[0]!);
    const slider = screen.getByRole("slider");
    fireEvent.change(slider, { target: { value: "4" } });
    fireEvent.change(slider, { target: { value: "2" } });
    expect(slider.getAttribute("aria-valuenow")).toBe("42");
  });

  it("BUG-070: a clicked option does not also add the search", () => {
    grid(
      [
        {
          id: "tags",
          editable: true,
          editor: { type: "multiselect", options: ["Done"], allowNew: true },
        },
      ],
      { tags: [] },
    );
    fireEvent.doubleClick(cells()[0]!);
    const search = screen.getByRole("combobox");
    fireEvent.change(search, { target: { value: "don" } });
    fireEvent.click(screen.getByRole("option", { name: "Done" }));
    fireEvent.blur(search);
    expect(cells()[0]!.textContent).toBe("Done");
  });
});

describe("person cells in a grid", () => {
  it("names the people in the list of a column that shows only pictures", () => {
    const people = [
      { id: "u1", name: "Maya Chen" },
      { id: "u2", name: "Luis Ortiz" },
    ];
    render(
      <Grid
        data={[{ id: "1", owner: ["u1"] }]}
        columns={[
          {
            id: "owner",
            editable: true,
            editor: { type: "person", people, multiple: true, display: "avatar" },
          },
        ]}
        getRowId={(row) => row.id}
        onSubmit={() => {}}
      />,
    );
    fireEvent.doubleClick(cells()[0]!);
    for (const option of screen.getAllByRole("option")) {
      expect(option.querySelector(".gridly-person-hidden")).toBeNull();
    }
    expect(screen.getByRole("option", { name: /Luis Ortiz/ })).toBeTruthy();
  });
});

describe("file preview", () => {
  const files = [
    { name: "photo.png", url: "/files/photo.png" },
    { name: "notes.docx", url: "/files/notes.docx" },
  ];
  const show = () => {
    const onSubmit = vi.fn();
    render(
      <Grid
        data={[{ id: "1", docs: files }]}
        columns={[{ id: "docs", editable: true, editor: { type: "file" } }]}
        getRowId={(row) => row.id}
        onSubmit={onSubmit}
      />,
    );
    return cells()[0]!;
  };
  const preview = () => screen.queryByRole("dialog", { hidden: true });

  it("shows a clicked file and steps through the others", () => {
    show();
    fireEvent.click(screen.getByRole("link", { name: "photo.png" }));
    expect(preview()!.querySelector("img")!.getAttribute("src")).toBe("/files/photo.png");
    fireEvent.keyDown(preview()!, { key: "ArrowRight" });
    expect(preview()!.textContent).toContain("no preview");
    fireEvent.keyDown(preview()!, { key: "Escape" });
    expect(preview()).toBeNull();
  });

  it("starts on the close button and holds the page still", () => {
    show();
    fireEvent.click(screen.getByRole("link", { name: "photo.png" }));
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Close preview");
    expect(document.documentElement.style.overflow).toBe("hidden");
    fireEvent.keyDown(preview()!, { key: "Escape" });
    expect(document.documentElement.style.overflow).toBe("");
  });

  it("keeps the editor open when the focus goes into the preview's viewer", () => {
    fireEvent.doubleClick(show());
    fireEvent.click(document.querySelector(".gridly-file-info a")!);
    fireEvent.blur(screen.getByRole("button", { name: "Close preview", hidden: true }));
    expect(document.querySelector(".gridly-file-editor")).not.toBeNull();
  });

  it("leaves Ctrl+click to the browser", () => {
    show();
    expect(
      fireEvent.click(screen.getByRole("link", { name: "photo.png" }), { ctrlKey: true }),
    ).toBe(true);
    expect(preview()).toBeNull();
  });

  it("opens with Ctrl+Enter on the cell, and its keys do not reach the grid", () => {
    const cell = show();
    fireEvent.mouseDown(cell);
    fireEvent.keyDown(cell, { key: "Enter", ctrlKey: true });
    fireEvent.keyDown(preview()!, { key: "Delete" });
    fireEvent.click(screen.getByRole("button", { name: "Close preview", hidden: true }));
    expect(screen.getByRole("link", { name: "photo.png" })).toBeTruthy();
  });

  it("is also there in the editor, and Escape closes only the preview", () => {
    const cell = show();
    fireEvent.doubleClick(cell);
    const link = document.querySelector<HTMLAnchorElement>(".gridly-file-info a")!;
    fireEvent.click(link);
    fireEvent.keyDown(preview()!, { key: "Escape" });
    expect(preview()).toBeNull();
    expect(document.querySelector(".gridly-file-editor")).not.toBeNull();
  });
});
