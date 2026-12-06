import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Evita que `next dev` genere archivos de instrucciones gestionados en la raíz.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  outputFileTracingIncludes: {
    "/api/pmtiles/[dataset]": ["./public/data/hotspots/*.pmtiles"],
  },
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
