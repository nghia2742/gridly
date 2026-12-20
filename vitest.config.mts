import { defineConfig } from "vitest/config";

export default defineConfig({
  // Playground tsconfig uses Next.js's `jsx: preserve`; transform JSX for
  // component tests that render App Router page modules directly.
  oxc: { jsx: { runtime: "automatic" } },
  test: {
    environment: "node",
  },
});
