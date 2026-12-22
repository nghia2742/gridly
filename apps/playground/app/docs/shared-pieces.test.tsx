// @vitest-environment jsdom

import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { createElement } from "react";
import { AnnotatedSample, type SampleNote } from "@/components/docs/annotated-sample";
import { Details } from "@/components/docs/details";
import { TaskChecklist } from "@/components/docs/task-checklist";

afterEach(cleanup);

const code = `const first = 1;
const list = [
  first,
];
export default list;`;

const sample = (notes: SampleNote[]) =>
  createElement(AnnotatedSample, { title: "sample.ts", code, notes });

const litLines = (container: HTMLElement) =>
  Array.from(container.querySelectorAll("[data-lit]"), (line) => line.textContent?.trim());

describe("details", () => {
  it("is a closed native disclosure with its text in the page", () => {
    const { container } = render(
      createElement(Details, { summary: "A rare case", children: "The answer." }),
    );
    const details = container.querySelector("details")!;
    expect(details.open).toBe(false);
    expect(details.querySelector("summary")?.textContent).toBe("A rare case");
    expect(details.textContent).toContain("The answer.");
  });
});

describe("annotated sample", () => {
  it("lights the lines a note finds by its text, one line or a range", () => {
    const { container } = render(
      sample([
        { title: "One line", body: "a", at: "const first" },
        { title: "A range", body: "b", at: ["const list", "];"] },
      ]),
    );
    expect(litLines(container)).toEqual(["const first = 1;"]);
    fireEvent.click(screen.getByRole("button", { name: /A range/ }));
    expect(litLines(container)).toEqual(["const list = [", "first,", "];"]);
  });

  it("fails on a text that the sample no longer has", () => {
    expect(() => sample([])).not.toThrow();
    expect(() =>
      AnnotatedSample({
        title: "sample.ts",
        code,
        notes: [{ title: "Gone", body: "a", at: "const second" }],
      }),
    ).toThrow("const second");
    // The last line has to come after the first one.
    expect(() =>
      AnnotatedSample({
        title: "sample.ts",
        code,
        notes: [{ title: "Gone", body: "a", at: ["export", "const first"] }],
      }),
    ).toThrow("const first");
  });
});

describe("task checklist", () => {
  const tasks = [
    { id: "a", title: "First", hint: "Do this" },
    { id: "b", title: "Second", hint: "Then this", action: createElement("button", null, "Help") },
  ];

  it("marks done tasks in words, the next one as the current step and shows the status", () => {
    render(createElement(TaskChecklist, { tasks, done: new Set(["a"]), status: "1 of 2 done." }));
    const [first, second] = screen.getAllByRole("listitem");
    expect(within(first!).getByText("Done:")).toBeTruthy();
    expect(first!.getAttribute("aria-current")).toBeNull();
    expect(within(second!).getByText("To do:")).toBeTruthy();
    expect(second!.getAttribute("aria-current")).toBe("step");
    expect(within(second!).getByRole("button", { name: "Help" })).toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe("1 of 2 done.");
  });
});
