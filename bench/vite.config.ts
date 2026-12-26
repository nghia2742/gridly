import { defineConfig } from "vite";

export default defineConfig({
  // One React for every grid: the npm Gridly must not bring its own.
  resolve: { dedupe: ["react", "react-dom"] },
  // The packages' "use client" lines draw a warning each.
  logLevel: "error",
  build: { chunkSizeWarningLimit: 4000 },
  preview: { port: 3200, strictPort: false },
});
