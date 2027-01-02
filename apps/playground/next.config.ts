import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@niano/gridly", "@niano/gridly-themes"],
  env: {
    // The text for /changelog. Pages are rendered again on the server after a deploy, where the
    // file at the root of the repository may be missing, so the build carries it.
    GRIDLY_CHANGELOG: readFileSync(join(process.cwd(), "../../CHANGELOG.md"), "utf8"),
    // The class table of /docs/api.
    GRIDLY_API_DOC: readFileSync(join(process.cwd(), "../../docs/API.md"), "utf8"),
  },
  async redirects() {
    // Docs pages that were merged into another one. A browser keeps the #anchor over a redirect.
    const moved = [
      ["/docs/choice-editors", "/docs/cell-types"],
      ["/docs/async-validation", "/docs/validation"],
      ["/docs/form-errors-submit", "/docs/forms"],
    ].map(([from, to]) => ({ source: from!, destination: to!, permanent: true }));
    // The wide grid is a setting of the playground now.
    const source = "/playground/wide";
    return [
      ...moved,
      {
        source,
        has: [{ type: "query", key: "columns" }],
        destination: "/playground",
        permanent: true,
      },
      { source, destination: "/playground?columns=120", permanent: true },
    ];
  },
};

export default nextConfig;
