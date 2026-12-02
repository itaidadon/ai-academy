import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/brand";
import { PUBLIC_PATHS } from "@/lib/robots";

// Public pages only (the same ones robots.txt opens).
export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PATHS.map((p) => ({ url: `${SITE_URL}${p === "/" ? "" : p}` || SITE_URL, changeFrequency: "weekly" as const, priority: p === "/" ? 1 : 0.7 }));
}
