import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@niano/gridly-core", "@niano/gridly", "@niano/gridly-themes"],
  env: {
    // The text for /changelog. Pages are rendered again on the server after a deploy, where the
    // file at the root of the repository may be missing, so the build carries it.
    GRIDLY_CHANGELOG: readFileSync(join(process.cwd(), "../../CHANGELOG.md"), "utf8"),
  },
  // The wide grid is a setting of the playground now.
  async redirects() {
    const source = "/playground/wide";
    return [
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
