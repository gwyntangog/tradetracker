import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Private, per-user pages. Cache Components stay off so session reads
  // can happen in layouts without extra streaming wrappers.
  cacheComponents: false,
};

export default nextConfig;
