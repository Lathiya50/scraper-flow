/** @type {import('next').NextConfig} */

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  // Browsers ignore HSTS over plain http, so this is harmless on localhost
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

// public/icons file names carry no content hash, so they get a
// day of caching plus a week of background revalidation, not immutable.
const staticAssetCache = [
  { key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" },
];

const nextConfig = {
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
    // Optimized images stay cached for a day (the default is 60 seconds)
    minimumCacheTTL: 86400,
  },
  async redirects() {
    // No public home page: "/" opens the dashboard, and the middleware sends
    // signed-out visitors on to /sign-in.
    return [
      { source: "/", destination: "/home", permanent: false },
      // Public pages that no longer exist: keep old links and bookmarks working
      ...["/landing", "/about", "/contact", "/privacy", "/terms"].map((source) => ({
        source,
        destination: "/",
        permanent: false,
      })),
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/icons/:path+", headers: staticAssetCache },
    ];
  },
  //   experimental: {
  //     serverComponentsExternalPackages: ["puppeteer-core"],
  //   },
};

export default nextConfig;
