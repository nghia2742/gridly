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

  it("tests and type-checks the packages with React 18", () => {
    const workflow = readFileSync(workflowPath, "utf8");
    const start = workflow.indexOf("\n  react-18:");
    const job = workflow.slice(start, workflow.indexOf("\n  build:", start));
    const { peerDependencies } = JSON.parse(
      readFileSync(join(process.cwd(), "packages", "react", "package.json"), "utf8"),
    );
    expect(peerDependencies.react).toContain("^18.0.0");
    for (const name of ["react", "react-dom", "@types/react", "@types/react-dom"]) {
      expect(job).toMatch(new RegExp(`pnpm\\.overrides\\.${name}=18\\.\\d+\\.\\d+`));
    }
    const steps = [
      "pnpm install --no-frozen-lockfile",
      "pnpm --filter @niano/gridly run typecheck",
      "packages/react/dist/index.d.ts",
      "pnpm exec vitest run packages",
    ].map((step) => job.indexOf(step));
    expect(steps).not.toContain(-1);
    expect(steps).toEqual([...steps].sort((a, b) => a - b));
  });

  it("holds the packages to their size budgets in the test job", () => {
    const { scripts } = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8"));
    // `pnpm test`, which the workflow runs, builds the packages and then runs tests/.
    expect(scripts.test).toMatch(/run build && vitest run$/);
    expect(existsSync(join(process.cwd(), "tests", "size-budget.test.ts"))).toBe(true);
  });

  it("installs the packed packages into a clean consumer", () => {
    const workflow = readFileSync(workflowPath, "utf8");
    expect(workflow).toContain("consumer:");
    expect(workflow).toContain("pnpm consumer");
    const scripts = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8")).scripts;
    // The script builds the packages itself, so the job needs no separate build step.
    expect(scripts.consumer).toMatch(/run build && node scripts\/consumer-fixture\.mjs$/);
  });

  it("runs the end-to-end journeys against a build", () => {
    const workflow = readFileSync(workflowPath, "utf8");
    const e2e = workflow.slice(workflow.indexOf("\n  e2e:"));
    expect(e2e).toContain("browser: [chromium, firefox, webkit]");
    expect(e2e).toContain("pnpm e2e --project=${{ matrix.browser }}");
    expect(e2e).toMatch(/timeout-minutes: \d+/);
    expect(e2e.indexOf("pnpm build")).toBeLessThan(e2e.indexOf("pnpm e2e"));
  });

  it("runs the journeys in the Playwright image of the installed version", () => {
    const workflow = readFileSync(workflowPath, "utf8");
    const { devDependencies } = JSON.parse(
      readFileSync(join(process.cwd(), "package.json"), "utf8"),
    );
    // Another version of the image has browsers that this Playwright cannot find.
    expect(workflow).toContain(
      `mcr.microsoft.com/playwright:v${devDependencies["@playwright/test"]}-`,
    );
  });
});

describe("publish contract", () => {
  const workflow = readFileSync(join(process.cwd(), ".github", "workflows", "publish.yml"), "utf8");
  const job = (name: string) =>
    workflow.match(new RegExp(`^  ${name}:\\n(?:(?:    .*)?\\n)*`, "m"))?.[0] ?? "";

  it("starts on a merge into main, or by hand as a dry run unless told otherwise", () => {
    const triggers = workflow.slice(workflow.indexOf("\non:"), workflow.indexOf("\npermissions:"));
    expect(triggers.match(/^ {2}\w+:/gm)).toEqual(["  push:", "  workflow_dispatch:"]);
    expect(triggers).toMatch(/push:\n {4}branches: \[main\]\n/);
    expect(triggers).toMatch(/dry_run:[^]*default: true/);
  });

  it("publishes only from main", () => {
    expect(job("guard")).toContain("!inputs.dry_run && github.ref != 'refs/heads/main'");
    expect(job("guard")).toContain("exit 1");
  });

  it("accepts an already published version only on a merge", () => {
    expect(job("publish")).toContain("github.event_name == 'push' && '--allow-published'");
  });

  it("publishes only after the whole ci workflow passed on the same commit", () => {
    expect(job("ci")).toContain("uses: ./.github/workflows/ci.yml");
    expect(readFileSync(workflowPath, "utf8")).toContain("workflow_call:");
    expect(job("publish")).toContain("needs: [ci, pack]");
  });

  it("uses trusted publishing, in a job that installs no dependencies", () => {
    expect(workflow).not.toContain("secrets.");
    expect(workflow.match(/id-token: write/g)).toHaveLength(1);
    expect(job("publish")).toContain("id-token: write");
    expect(job("publish")).not.toContain("pnpm");
  });
});
