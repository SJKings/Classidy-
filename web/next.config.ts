import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The web app (built from ../mobile into public/app) is a single-page app:
  // every /app/... address that isn't a file loads its index.html.
  async rewrites() {
    return [
      { source: "/app", destination: "/app/index.html" },
      { source: "/app/:path*", destination: "/app/index.html" },
    ];
  },
  async headers() {
    // The API is called from the mobile app (and Expo web during development).
    return [
      {
        source: "/app/_expo/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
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
