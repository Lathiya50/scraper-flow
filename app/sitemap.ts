import type { MetadataRoute } from "next";
import { LAST_UPDATED, siteUrl } from "@/lib/marketing/content";

export default function sitemap(): MetadataRoute.Sitemap {
  const url = siteUrl();
  // A fixed date: a per-request new Date() would claim the page changes on every fetch
  const lastModified = new Date(LAST_UPDATED);
  return [
    { url: `${url}/`, lastModified, changeFrequency: "weekly", priority: 1 },
    ...["/about", "/contact", "/privacy", "/terms"].map((path) => ({
      url: `${url}${path}`,
      lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.5,
    })),
  ];
}
