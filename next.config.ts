import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cloudflare's free plan has no image-resizing service, so serve images as-is.
  images: { unoptimized: true },
};

export default nextConfig;

// Lets `npm run dev` see Cloudflare bindings locally (none yet; ready for later).
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
initOpenNextCloudflareForDev();
