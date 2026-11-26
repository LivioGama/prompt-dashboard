import type { NextConfig } from "next";

// Type checking runs through TypeScript 7 (`bun run typecheck`), not Next's build step.
const nextConfig: NextConfig = {
  typescript: { ignoreBuildErrors: true },
};

export default nextConfig;
