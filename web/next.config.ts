import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    // The API is called from the mobile app (and Expo web during development).
    return [
      {
        source: "/api/:path*",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "Access-Control-Allow-Methods", value: "GET,POST,DELETE,OPTIONS" },
          { key: "Access-Control-Allow-Headers", value: "content-type, authorization" },
        ],
      },
    ];
  },
};

export default nextConfig;
