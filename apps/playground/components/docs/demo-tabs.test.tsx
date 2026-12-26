// @vitest-environment jsdom

import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DemoTabs } from "@/components/docs/demo-tabs";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function Counter() {
  const [count, setCount] = useState(0);
  return <button onClick={() => setCount(count + 1)}>Clicked {count}</button>;
}

const tab = (name: string) => screen.getByRole("tab", { name });
const panel = (name: string) =>
  document.getElementById(tab(name).getAttribute("aria-controls")!)!;

const oneFile = () =>
  render(
    <DemoTabs label="Counter" title="counter.tsx" code="const one = 1;">
      <Counter />
    </DemoTabs>,
  );

describe("demo tabs", () => {
  it("shows the preview first and links each tab to its panel", () => {
    oneFile();
    expect(screen.getByRole("tablist", { name: "Counter" })).toBeTruthy();
    expect(tab("Preview").getAttribute("aria-selected")).toBe("true");
    expect(panel("Preview").hasAttribute("inert")).toBe(false);
    expect(panel("Code").hidden).toBe(true);
    expect(panel("Code").getAttribute("aria-labelledby")).toBe(tab("Code").id);
    expect(screen.queryByRole("group", { name: "File" })).toBeNull();
  });

  it("moves between the tabs with the arrow, Home and End keys", () => {
    oneFile();
    for (const [key, selected] of [
      ["ArrowRight", "Code"],
      ["ArrowRight", "Preview"],
      ["ArrowLeft", "Code"],
      ["Home", "Preview"],
      ["End", "Code"],
    ] as const) {
      const current = screen.getByRole("tab", { selected: true });
      fireEvent.keyDown(current, { key });
      expect(document.activeElement, key).toBe(tab(selected));
      expect(tab(selected).getAttribute("aria-selected")).toBe("true");
      expect(tab(selected).tabIndex).toBe(0);
      expect(screen.getAllByRole("tab").filter((other) => other.tabIndex === 0)).toHaveLength(1);
    }
  });

  it("keeps the preview mounted while the code is shown", () => {
    oneFile();
    fireEvent.click(screen.getByRole("button", { name: "Clicked 0" }));
    fireEvent.click(tab("Code"));
    expect(panel("Preview").hasAttribute("inert")).toBe(true);
    expect(panel("Code").hidden).toBe(false);
    expect(panel("Code").querySelector("pre")?.textContent).toBe("const one = 1;");
    fireEvent.click(tab("Preview"));
    expect(screen.getByRole("button", { name: "Clicked 1" })).toBeTruthy();
  });

  it("copies the shown file from either tab", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { userAgent: navigator.userAgent, clipboard: { writeText } });
    render(
      <DemoTabs
        label="Theme"
        files={[
          { title: "grid.tsx", code: "const grid = 1;" },
          { title: "grid.css", code: ".grid {}" },
        ]}
      >
        demo
      </DemoTabs>,
    );
    const copy = async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy code" }));
      await screen.findByRole("button", { name: "Copied" });
    };

    await copy();
    expect(writeText).toHaveBeenLastCalledWith("const grid = 1;");

    fireEvent.click(tab("Code"));
    fireEvent.click(screen.getByRole("button", { name: "grid.css" }));
    await copy();
    expect(writeText).toHaveBeenLastCalledWith(".grid {}");
    expect(screen.getByLabelText("grid.css").textContent).toBe(".grid {}");
  });
});
