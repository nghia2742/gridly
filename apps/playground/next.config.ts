import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@niano/gridly-core", "@niano/gridly", "@niano/gridly-themes"],
};

export default nextConfig;
