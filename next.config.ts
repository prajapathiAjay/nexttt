import type { NextConfig } from "next";

// Security headers sent with every response.
const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  // Cache Components: data is dynamic by default and you opt into caching with
  // "use cache". Request-time reads (cookies, params, searchParams) must sit behind <Suspense>.
  cacheComponents: true,
  partialPrefetching: true,

  // Don't advertise the framework in the X-Powered-By header.
  poweredByHeader: false,

  experimental: {
    // Enables forbidden() / unauthorized() and the forbidden.tsx file convention.
    authInterrupts: true,
  },

  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },

  // Old URL kept working after a rename: a permanent (308) redirect.
  async redirects() {
    return [{ source: "/app", destination: "/dashboard", permanent: true }];
  },

  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
