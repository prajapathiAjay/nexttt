import type { MetadataRoute } from "next";
import { changelog } from "@/lib/changelog";

const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

// Served at /sitemap.xml. Lists only public pages.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: baseUrl, changeFrequency: "weekly", priority: 1 },
    { url: `${baseUrl}/changelog`, changeFrequency: "weekly", priority: 0.6 },
    ...changelog.map((entry) => ({
      url: `${baseUrl}/changelog/${entry.slug}`,
      lastModified: entry.date,
      changeFrequency: "yearly" as const,
      priority: 0.4,
    })),
    { url: `${baseUrl}/login`, priority: 0.3 },
    { url: `${baseUrl}/register`, priority: 0.3 },
  ];
}
