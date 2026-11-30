import type { NextConfig } from "next";
import path from "path";

const apiProxyTarget = process.env.API_PROXY_TARGET?.replace(/\/$/, "");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  turbopack: {
    root: path.join(__dirname),
  },
  async rewrites() {
    const rewrites = [
      {
        // Android app links: / .well-known must not be a dot-folder in Next.
        source: "/.well-known/assetlinks.json",
        destination: "/assetlinks.json",
      },
    ];

    if (apiProxyTarget) {
      rewrites.push({
        source: "/backend/:path*",
        destination: `${apiProxyTarget}/:path*`,
      });
    }

    return rewrites;
  },
  images: {
    remotePatterns: [
      { hostname: "7pn4qtdrnj.ufs.sh" },
      { hostname: "maps.googleapis.com" },
      { hostname: "images.unsplash.com" },
      { hostname: "upload.wikimedia.org" },
      { hostname: "commons.wikimedia.org" },
      { hostname: "**.neon.tech" },
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains",
          },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          {
            key: "X-Permitted-Cross-Domain-Policies",
            value: "none",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(self)",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
