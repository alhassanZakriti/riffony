import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // The address Vercel gave the live site. Previews have addresses of their own, which this leaves alone.
  redirects: async () => [
    {
      source: "/:path*",
      has: [{ type: "host", value: "riffony\\.vercel\\.app" }],
      destination: "https://riffony.pro/:path*",
      permanent: true,
    },
  ],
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
