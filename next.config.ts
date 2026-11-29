import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  async redirects() {
    return [
      {
        source: "/dashboard/vault/create",
        destination: "/org/crear",
        permanent: false,
      },
      {
        source: "/dashboard/vault/:address",
        destination: "/vault/:address",
        permanent: false,
      },
      {
        source: "/dashboard",
        destination: "/org",
        permanent: false,
      },
      {
        source: "/claim",
        destination: "/beneficiario",
        permanent: false,
      },
    ];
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
