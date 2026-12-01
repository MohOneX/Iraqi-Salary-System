import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* Allow Cloud Agent / publish preview hosts to talk to Next.js HMR */
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  /* Keep interactions reliable in embedded previews */
  cacheComponents: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
