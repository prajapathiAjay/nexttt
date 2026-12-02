import type { MetadataRoute } from "next";

const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

// Served at /robots.txt. Public pages are crawlable; the signed-in app and the API are not.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/dashboard", "/projects", "/settings", "/admin", "/api"] },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
