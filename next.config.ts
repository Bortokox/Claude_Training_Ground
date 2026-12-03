import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Uploaded photos are resized and served as AVIF/WebP by next/image.
    localPatterns: [{ pathname: "/uploads/**" }],
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;
