import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { describe, it, expect } from "vitest";

const workflowPath = join(process.cwd(), ".github", "workflows", "ci.yml");

describe("CI contract", () => {
  it("defines a pull request workflow", () => {
    expect(existsSync(workflowPath)).toBe(true);
    const workflow = readFileSync(workflowPath, "utf8");
    expect(workflow).toContain("pull_request:");
  });

  it("runs typecheck and test steps whose failures fail CI", () => {
    const workflow = readFileSync(workflowPath, "utf8");
    expect(workflow).toContain("pnpm typecheck");
    expect(workflow).toContain("pnpm test");
    expect(workflow).not.toContain("continue-on-error: true");
    expect(workflow).not.toContain("|| true");
  });

  it("runs lint and build steps", () => {
    const workflow = readFileSync(workflowPath, "utf8");
    expect(workflow).toContain("pnpm lint");
    expect(workflow).toContain("pnpm build");
  });

  it("runs the end-to-end journeys against a build", () => {
    const workflow = readFileSync(workflowPath, "utf8");
    expect(workflow).toContain("playwright install");
    expect(workflow).toContain("pnpm e2e");
    expect(workflow.indexOf("pnpm build", workflow.indexOf("e2e:"))).toBeLessThan(
      workflow.indexOf("pnpm e2e"),
    );
  });
});
