import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  images: {
    qualities: [45, 75],
  },
  // The apps ranking's first page is the home page.
  async redirects() {
    return [{ source: "/apps", destination: "/", permanent: true }];
  },
};

export default nextConfig;
