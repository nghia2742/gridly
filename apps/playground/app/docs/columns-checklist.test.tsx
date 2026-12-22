// @vitest-environment jsdom

import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { ColumnsDemo } from "@/components/demos/columns-demo";

beforeAll(() => {
  // jsdom has no layout; give the virtualizer a size so rows render.
  Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, value: 400 });
  Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, value: 800 });
});

afterEach(cleanup);

const openMenu = (column: string) =>
  fireEvent.click(screen.getByRole("button", { name: new RegExp(`^${column} column options`) }));

const status = () =>
  screen.getAllByRole("status").find((node) => node.textContent?.includes("done"))?.textContent;

describe("columns demo checklist", () => {
  it("ticks resize, pin and hide, but not unpin", () => {
    render(createElement(ColumnsDemo));
    expect(status()).toBe("0 of 3 done.");

    openMenu("Name");
    fireEvent.click(screen.getByRole("button", { name: "None (unpin)" }));
    expect(status()).toBe("0 of 3 done.");

    openMenu("Email");
    const width = screen.getByRole("spinbutton", { name: "Width of Email in pixels" });
    fireEvent.change(width, { target: { value: "200" } });
    fireEvent.keyDown(width, { key: "Enter" });
    expect(status()).toBe("1 of 3 done.");

    fireEvent.click(screen.getByRole("button", { name: "Pin left" }));
    expect(status()).toBe("2 of 3 done.");

    openMenu("Role");
    fireEvent.click(screen.getByRole("button", { name: "Hide column" }));
    expect(status()).toBe("All three done.");
  });
});
