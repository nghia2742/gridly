import { describe, expect, it, vi } from "vitest";
import { docsPages } from "@/components/docs/docs-pages";

describe("redirects of merged docs pages", () => {
  it("sends each old address, for good, to a page that is listed", async () => {
    // The config reads the changelog from the folder the build runs in.
    vi.spyOn(process, "cwd").mockReturnValue(`${process.cwd()}/apps/playground`);
    const { default: config } = await import("../../next.config");
    const redirects = await config.redirects!();
    const docs = redirects.filter(({ source }) => source.startsWith("/docs/"));

    expect(docs.map(({ source, destination }) => [source, destination])).toEqual([
      ["/docs/choice-editors", "/docs/cell-types"],
      ["/docs/async-validation", "/docs/validation"],
      ["/docs/form-errors-submit", "/docs/forms"],
    ]);
    const listed = docsPages.map((page) => page.href);
    for (const { source, destination, permanent } of docs) {
      expect(permanent).toBe(true);
      expect(listed).toContain(destination);
      expect(listed).not.toContain(source);
    }
  });
});
