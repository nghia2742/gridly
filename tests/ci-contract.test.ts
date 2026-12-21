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

  it("installs the packed packages into a clean consumer", () => {
    const workflow = readFileSync(workflowPath, "utf8");
    expect(workflow).toContain("consumer:");
    expect(workflow).toContain("pnpm consumer");
    const scripts = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8")).scripts;
    // The script builds the packages itself, so the job needs no separate build step.
    expect(scripts.consumer).toMatch(/run build && node scripts\/consumer-fixture\.mjs$/);
  });

  it("runs on pushes to main and develop", () => {
    const workflow = readFileSync(workflowPath, "utf8");
    expect(workflow).toMatch(/push:\n\s+branches: \[main, develop\]/);
  });

  it("lets only release/* branches merge into main", () => {
    const policyPath = join(process.cwd(), ".github", "workflows", "branch-policy.yml");
    expect(existsSync(policyPath)).toBe(true);
    const policy = readFileSync(policyPath, "utf8");
    // The main ruleset requires this job by name.
    expect(policy).toContain("release-branch-only:");
    expect(policy).toMatch(/pull_request:\n\s+branches: \[main\]/);
    // Re-run when someone retargets an open pull request to main.
    expect(policy).toContain("edited");
    expect(policy).toContain("release/*)");
    expect(policy).toContain("exit 1");
    // The branch name reaches the script through the environment, never spliced in.
    expect(policy).toContain("HEAD_REF: ${{ github.head_ref }}");
    expect(policy.split("run: |")[1]).not.toContain("${{");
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
