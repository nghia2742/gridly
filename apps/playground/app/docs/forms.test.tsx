// @vitest-environment jsdom

import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor, within } from "@testing-library/react";
import { FormDemo } from "@/components/demos/form-demo";

beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, "clientHeight", {
    get() {
      return 400;
    },
    configurable: true,
  });
  Object.defineProperty(HTMLElement.prototype, "clientWidth", {
    get() {
      return 800;
    },
    configurable: true,
  });
});

const cell = (row: number, column: number) =>
  document.querySelectorAll("tr.gridly-row:has(td)")[row]?.querySelectorAll("td")[
    column
  ] as HTMLElement;
const status = () => screen.getAllByRole("status").map((node) => node.textContent).join(" | ");
const slow = { timeout: 3_000 };

function type(row: number, column: number, value: string) {
  fireEvent.doubleClick(cell(row, column));
  const input = within(cell(row, column)).getByRole("textbox");
  fireEvent.change(input, { target: { value } });
  fireEvent.blur(input);
}

describe("form demo in the docs", () => {
  afterEach(cleanup);

  it("marks a changed cell and discards it", () => {
    render(<FormDemo />);
    type(0, 1, "Jasmine tea");
    expect(cell(0, 1).className).toContain("gridly-cell-changed");
    expect(status()).toContain("1 changed cell");
    fireEvent.click(screen.getByRole("button", { name: "Discard changes" }));
    expect(cell(0, 1).textContent).toBe("Green tea");
  });

  it("lists an error, blocks the save and lets the server reject a price", async () => {
    render(<FormDemo errorList submit />);
    type(1, 2, "abc");
    expect(screen.getByText("1 error")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(status()).toContain("Fix the errors first."));

    type(1, 2, "10");
    type(1, 3, "150");
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(status()).toContain("The server rejected some cells."), slow);
    expect(screen.getByRole("button", { name: /The server allows up to \$100/ })).toBeTruthy();
  });

  it("checks a SKU asynchronously", async () => {
    render(<FormDemo asyncSku errorList />);
    type(0, 0, "TEA-900");
    expect(cell(0, 0).className).toContain("gridly-cell-pending");
    await waitFor(() => expect(cell(0, 0).className).toContain("gridly-cell-invalid"), slow);
    expect(screen.getByRole("button", { name: /This SKU is already in use/ })).toBeTruthy();
  });
});
