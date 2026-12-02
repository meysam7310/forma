
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep Turbopack scoped to the FORMA project.
  turbopack: {
    root: process.cwd(),
  },

  // Allow optimized product photography from Unsplash.
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
