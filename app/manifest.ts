import type { MetadataRoute } from "next";
import { webManifest } from "@/lib/manifest";

// Served at /manifest.webmanifest. Built in lib/manifest.ts (tested there).
// Built once with the site (it already was; saying so lets the iPhone app build, a static export, include it).
export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return webManifest();
}
