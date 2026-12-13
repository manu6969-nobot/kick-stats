import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* cacheComponents désactivé : il empêchait l'hydratation des filtres client */
  allowedDevOrigins: ["127.0.0.1"],
  experimental: {
    agentUpgrade: "security",
    // Les pages de scores sont statiques (revalidate 60). Sans ça, le
    // navigateur réaffiche l’ancien classement jusqu’à 5 minutes après
    // un enregistrement admin.
    staleTimes: { static: 0, dynamic: 0 },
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
