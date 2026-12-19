import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@gridly/core", "@gridly/react", "@gridly/themes"],
};

export default nextConfig;
