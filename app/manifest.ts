import type { MetadataRoute } from "next";
import { webManifest } from "@/lib/manifest";

// Served at /manifest.webmanifest. Built in lib/manifest.ts (tested there).
export default function manifest(): MetadataRoute.Manifest {
  return webManifest();
}
