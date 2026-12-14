/** @type {import('next').NextConfig} */

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  // Browsers ignore HSTS over plain http, so this is harmless on localhost
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

// public/landing and public/icons file names carry no content hash, so they
// get a day of caching plus a week of background revalidation, not immutable.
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
    // The landing page used to live at /landing; it is "/" now. Permanent
    // (308) so old links and bookmarks keep working and search engines move on.
    return [{ source: "/landing", destination: "/", permanent: true }];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // :path+ (not *) so the /landing redirect itself is not cached
      { source: "/landing/:path+", headers: staticAssetCache },
      { source: "/icons/:path+", headers: staticAssetCache },
    ];
  },
  //   experimental: {
  //     serverComponentsExternalPackages: ["puppeteer-core"],
  //   },
};

export default nextConfig;
