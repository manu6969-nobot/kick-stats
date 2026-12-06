import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* cacheComponents désactivé : il empêchait l'hydratation des filtres client */
  allowedDevOrigins: ["127.0.0.1"],
  experimental: {
    agentUpgrade: "security",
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
