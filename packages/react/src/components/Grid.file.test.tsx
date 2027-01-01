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
