import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [{ protocol: "https", hostname: "cdn.sanity.io" }],
  },
  async redirects() {
    // The old Payload admin lived at /admin; send bookmarks to Sanity Studio.
    return [{ source: "/admin/:path*", destination: "/studio", permanent: false }];
  },
};

export default nextConfig;
