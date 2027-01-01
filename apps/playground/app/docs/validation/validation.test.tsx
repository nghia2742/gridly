// @vitest-environment jsdom

import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor, within } from "@testing-library/react";
import ValidationDocsPage from "./page";
import {
  asyncCode,
  customEditorCode,
  defaultsCode,
  pasteCode,
  pasteSample,
  precedenceCode,
  schemaCode,
  serverCode,
  validateCode,
} from "@/components/demos/validation-code";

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

const slow = { timeout: 3_000 };

/** The button that shows each example, by the accessible name of the example. */
const CHOICES: Record<string, string> = {
  "Required columns example": "Required",
  "Validate function example": "validate",
  "Zod schema example": "Zod schema",
  "Built-in defaults example": "Built-in",
  "Precedence example": "Which wins",
  "Custom editor example": "Custom editor",
  "Paste, cut and fill example": "Paste",
  "Async check example": "Server check",
  "Server errors example": "Save errors",
};

/** Chooses one example of the page, and reads it by its accessible name. */
function example(name: string) {
  const choices = screen.getByRole("group", { name: "Rule" });
  fireEvent.click(within(choices).getByRole("button", { name: CHOICES[name]! }));
  const root = screen.getByRole("group", { name });
  const scope = within(root);
  const cell = (row: number, column: number) =>
    root.querySelectorAll("tr.gridly-row:has(td)")[row]?.querySelectorAll("td")[
      column
    ] as HTMLElement;
  const open = (row: number, column: number) => {
    fireEvent.doubleClick(cell(row, column));
    return within(cell(row, column)).getByRole("textbox");
  };
  /** Types into a cell and leaves it, which keeps an invalid value as an error. */
  const type = (row: number, column: number, value: string) => {
    const input = open(row, column);
    fireEvent.change(input, { target: { value } });
    fireEvent.blur(input);
  };
  const errors = () => within(scope.getByRole("region", { name: "Current errors" }));
  const summary = () => errors().getByRole("status").textContent ?? "";
  /** What the grid's own bar says, such as the result of a save. */
  const bar = () => root.querySelector(".gridly-toolbar-status")?.textContent ?? "";
  return { root, scope, cell, open, type, errors, summary, bar };
}

describe("validation examples page", () => {
  afterEach(cleanup);

  it("marks the columns that must be filled in", () => {
    render(<ValidationDocsPage />);
    const { scope, cell, type, errors } = example("Required columns example");
    const marked = scope
      .getAllByRole("columnheader")
      .filter((header) => header.getAttribute("aria-required") === "true")
      .map((header) => header.getAttribute("data-column-id"));
    expect(marked).toEqual(["name", "team"]);
    type(0, 0, "");
    type(0, 1, "");
    type(0, 2, "");
    expect(errors().getByText("Row 1, Name: Required")).toBeTruthy();
    expect(errors().getByText("Row 1, Team: Pick a team")).toBeTruthy();
    expect(cell(0, 2).getAttribute("aria-invalid")).not.toBe("true");
  });

  it("rejects text in a number cell and keeps an empty one as an error", async () => {
    render(<ValidationDocsPage />);
    const { cell, open, type, errors, summary } = example("Built-in defaults example");

    const input = open(0, 1);
    fireEvent.change(input, { target: { value: "ten" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(await within(cell(0, 1)).findByText("Invalid number")).toBeTruthy();
    fireEvent.keyDown(input, { key: "Escape" });

    type(1, 1, "");
    expect(cell(1, 1).getAttribute("aria-invalid")).toBe("true");
    expect(summary()).toContain("1 error");
    expect(errors().getByText("validation")).toBeTruthy();
    expect(errors().getByText(/Row 2, Qty:/)).toBeTruthy();
  });

  it("shows the message a validate function returns", () => {
    render(<ValidationDocsPage />);
    const { cell, type, errors } = example("Validate function example");
    type(0, 1, "maya@");
    type(1, 2, "12");
    type(2, 3, "Pro");
    expect(cell(0, 1).getAttribute("aria-invalid")).toBe("true");
    expect(errors().getByText("Row 1, Email: Enter an email such as ana@example.com")).toBeTruthy();
    expect(errors().getByText("Row 2, Age: Age must be a whole number from 18 to 120")).toBeTruthy();
    expect(errors().getByText("Row 3, Plan: Choose Free, Team or Enterprise")).toBeTruthy();
  });

  it("shows a Zod schema's message and accepts an optional empty cell", () => {
    render(<ValidationDocsPage />);
    const { cell, type, errors, summary } = example("Zod schema example");
    type(0, 0, "tea-1");
    type(0, 1, "2.5");
    type(1, 2, "Mugs");
    type(2, 3, "");
    expect(errors().getByText("Row 1, SKU: Use the form ABC-123")).toBeTruthy();
    expect(errors().getByText("Row 1, Stock: Use a whole number")).toBeTruthy();
    expect(errors().getByText("Row 2, Category: Choose Tea, Cups or Pots")).toBeTruthy();
    expect(cell(2, 3).getAttribute("aria-invalid")).not.toBe("true");
    expect(summary()).toContain("3 errors");
  });

  it("runs validate instead of the schema when a column has both", () => {
    render(<ValidationDocsPage />);
    const { cell, type, errors, summary } = example("Precedence example");
    type(0, 0, "ABCDEFG");
    expect(cell(0, 0).getAttribute("aria-invalid")).not.toBe("true");
    expect(summary()).toContain("No errors");
    type(1, 0, "ab12");
    expect(errors().getByText("Row 2, Code: Validate: capital letters only")).toBeTruthy();
  });

  it("keeps a custom editor open when its value is rejected", async () => {
    render(<ValidationDocsPage />);
    const { cell, summary } = example("Custom editor example");
    fireEvent.doubleClick(cell(0, 1));
    const input = within(cell(0, 1)).getByLabelText("Date editor");
    // 2026-03-07 is a Saturday.
    fireEvent.change(input, { target: { value: "2026-03-07" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(await within(cell(0, 1)).findByText("Pick a weekday")).toBeTruthy();
    expect(within(cell(0, 1)).getByLabelText("Date editor")).toBeTruthy();
    expect(summary()).toContain("No errors");
  });

  it("keeps invalid pasted and cut values as errors and blocks the save", async () => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: () => Promise.resolve(),
      },
      configurable: true,
    });
    render(<ValidationDocsPage />);
    const { scope, cell, errors, summary, bar } = example("Paste, cut and fill example");

    fireEvent.click(cell(0, 0));
    fireEvent.paste(cell(0, 0), { clipboardData: { getData: () => pasteSample } });
    await waitFor(() => expect(cell(0, 0).textContent).toBe("Mugs"));
    expect(cell(1, 0).getAttribute("aria-invalid")).toBe("true");
    expect(errors().getByText("Row 2, Product: Product is required")).toBeTruthy();
    expect(errors().getByText("Row 2, Qty: Qty must be a whole number from 1")).toBeTruthy();
    expect(cell(2, 1).getAttribute("aria-invalid")).toBe("true");
    expect(summary()).toContain("3 errors");

    fireEvent.mouseDown(cell(3, 0));
    fireEvent.keyDown(cell(3, 0), { key: "x", ctrlKey: true });
    await waitFor(() => expect(summary()).toContain("4 errors"));

    fireEvent.click(scope.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(bar()).toContain("Fix the errors first"));
  });

  it("marks a cell pending, then shows the async result", async () => {
    render(<ValidationDocsPage />);
    const { cell, type, errors } = example("Async check example");
    type(0, 0, "admin");
    expect(cell(0, 0).className).toContain("gridly-cell-pending");
    await waitFor(() => expect(cell(0, 0).getAttribute("aria-invalid")).toBe("true"), slow);
    expect(errors().getByText("async")).toBeTruthy();
    expect(errors().getByText("Row 1, Username: This username is taken")).toBeTruthy();
  });

  it("shows the cells the server rejects", async () => {
    render(<ValidationDocsPage />);
    const { scope, cell, type, errors, bar } = example("Server errors example");
    type(1, 1, "150");
    fireEvent.click(scope.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(bar()).toContain("Some cells were rejected"), slow);
    expect(cell(1, 1).getAttribute("aria-invalid")).toBe("true");
    expect(errors().getByText("server")).toBeTruthy();
    expect(errors().getByText("Row 2, Price: The server allows up to 100")).toBeTruthy();
  });

  it("shows every message in the code next to its example", () => {
    const messages: Array<[string, string[]]> = [
      [defaultsCode, ['editor: "number"']],
      [
        validateCode,
        [
          "Name must be at least 2 characters",
          "Enter an email such as ana@example.com",
          "Age must be a whole number from 18 to 120",
          "Choose Free, Team or Enterprise",
        ],
      ],
      [
        schemaCode,
        [
          "Use the form ABC-123",
          "Use a whole number",
          "Stock cannot be negative",
          "Choose Tea, Cups or Pots",
          "Discount is at most 50%",
          ".optional()",
        ],
      ],
      [precedenceCode, ["Schema: exactly 4 characters", "Validate: capital letters only"]],
      [customEditorCode, ["Pick a weekday", "renderEditor"]],
      [pasteCode, ["Product is required", "Qty must be a whole number from 1"]],
      [asyncCode, ["This username is taken", "Use 3 to 15 lowercase letters, digits or _"]],
      [serverCode, ["The server allows up to 100", "Price must be more than 0"]],
    ];
    for (const [code, expected] of messages) {
      for (const text of expected) expect(code).toContain(text);
    }
  });
});
