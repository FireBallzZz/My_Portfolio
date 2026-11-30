import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    // Serve AVIF first, then WebP, for the hero portrait.
    formats: ["image/avif", "image/webp"],
  },
  experimental: {
    // Tree-shake icon / animation barrels so only used exports ship.
    optimizePackageImports: ["lucide-react", "framer-motion"],
  },
};

export default nextConfig;
