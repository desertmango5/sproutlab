import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  env: {
    // Evaluated when `next build` runs, so it records when this deployment
    // was built rather than when the server happened to start.
    NEXT_PUBLIC_BUILD_TIME: new Date().toISOString(),
  },
};

export default nextConfig;
