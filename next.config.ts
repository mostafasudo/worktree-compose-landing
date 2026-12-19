import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every page has a markdown twin: /guides/x.md, and /index.md for the home page.
  async rewrites() {
    return [
      { source: "/index.md", destination: "/md/index" },
      { source: "/:section/:slug.md", destination: "/md/:section/:slug" },
    ];
  },
};

export default nextConfig;
