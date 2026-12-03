import fs from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";

/**
 * Project 1's old address goes to the first lesson of the unit that has the Scam Rule Tester
 * (unit 3), once those lessons exist. Saved project work keeps its key, so nothing is lost.
 * Worked out from the built lesson and unit files (scripts/build-lessons.mjs runs first).
 */
function p1Redirects() {
  try {
    const read = (f: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(), "lib", f), "utf8"));
    const units: { tester: unknown; lessons: number[] }[] = read("units.generated.json");
    const lessons: { order: number; slug: string; draft: boolean }[] = read("lessons.generated.json");
    const u = units.find((x) => x.tester);
    const first = u && lessons.find((l) => l.order === u.lessons[0] && !l.draft);
    if (!first) return [];
    return [{ source: "/projects/p1-scam-message-detector", destination: `/lessons/${first.slug}`, permanent: false }];
  } catch {
    return [];
  }
}

/**
 * Units moved from /units/<number> to /units/<slug> (the new units, Dec 2). Old addresses used the
 * fixed key, so /units/3 and /lab/4 still reach the same unit (Scam, ChatGPT) at its new address.
 */
function unitRedirects() {
  try {
    const units: { unit: number; slug: string }[] = JSON.parse(fs.readFileSync(path.join(process.cwd(), "lib", "units.generated.json"), "utf8"));
    return units.flatMap((u) => [
      { source: `/units/${u.unit}`, destination: `/units/${u.slug}`, permanent: true },
      { source: `/lab/${u.unit}`, destination: `/lab/${u.slug}`, permanent: true },
    ]);
  } catch {
    return [];
  }
}

const nextConfig: NextConfig = {
  // Cloudflare's free plan has no image-resizing service, so serve images as-is.
  images: { unoptimized: true },
  async redirects() {
    return [...p1Redirects(), ...unitRedirects()];
  },
};

export default nextConfig;

// Lets `npm run dev` see Cloudflare bindings locally (none yet; ready for later).
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
initOpenNextCloudflareForDev();
