import { createRoot } from "react-dom/client";
import type { Adapter, GridlyAdapter, Setup } from "./adapters/types.js";
import { createRows, type Kind } from "./data.js";
import { createOps } from "./ops.js";

declare global {
  interface Window {
    bench: ReturnType<typeof createOps>;
  }
}

const params = new URLSearchParams(location.search);
const name = params.get("grid") ?? "next";
const setup: Setup = {
  rows: createRows(
    Number(params.get("rows") ?? 10_000),
    Number(params.get("cols") ?? 12),
    (params.get("data") as Kind | null) ?? undefined,
  ),
  columns: Number(params.get("cols") ?? 12),
  form: params.get("mode") !== "read",
};

// Each grid is a chunk of its own, with its own styles, so a page loads one grid only.
const load: Record<string, () => Promise<{ default: (setup: Setup) => Adapter | GridlyAdapter }>> =
  {
    prev: () => import("./adapters/prev.js"),
    next: () => import("./adapters/next.js"),
    ag: () => import("./adapters/ag.js"),
  };
const adapter = (await load[name]!()).default(setup);
window.bench = createOps(adapter, setup, () =>
  createRoot(document.getElementById("root")!).render(adapter.element),
);
