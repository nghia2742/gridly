import { fileURLToPath } from "node:url";
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  // Playground tsconfig uses Next.js's `jsx: preserve`; transform JSX for
  // component tests that render App Router page modules directly.
  oxc: { jsx: { runtime: "automatic" } },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./apps/playground", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    // Agent worktrees under .claude hold copies of the repo; do not run their tests.
    exclude: [...configDefaults.exclude, ".claude/**", "e2e/**"],
  },
});
