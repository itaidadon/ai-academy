import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/brand";
import { sitemapUrls } from "@/lib/robots";

// Public pages only (the same ones robots.txt opens).
// Built once with the site (it already was; saying so lets the iPhone app build, a static export, include it).
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapUrls(SITE_URL).map((url) => ({ url, changeFrequency: "weekly" as const, priority: url === SITE_URL ? 1 : 0.7 }));
}
