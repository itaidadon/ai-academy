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
 * Units moved from /units/<number> to /units/<slug> (the new units, Dec 2). Only addresses that existed
 * before redirect: /units/1-4 and /lab/4 (by key, so /units/3 still reaches Scam, /lab/4 ChatGPT).
 */
const OLD_UNIT_PAGES = [1, 2, 3, 4];
const OLD_LAB_PAGES = [4];
function unitRedirects() {
  try {
    const units: { unit: number; slug: string }[] = JSON.parse(fs.readFileSync(path.join(process.cwd(), "lib", "units.generated.json"), "utf8"));
    return units.flatMap((u) => [
      ...(OLD_UNIT_PAGES.includes(u.unit) ? [{ source: `/units/${u.unit}`, destination: `/units/${u.slug}`, permanent: true }] : []),
      ...(OLD_LAB_PAGES.includes(u.unit) ? [{ source: `/lab/${u.unit}`, destination: `/lab/${u.slug}`, permanent: true }] : []),
    ]);
  } catch {
    return [];
  }
}

/**
 * The iPhone app build (Brief #36): `npm run build:app` sets GLIMZU_APP=1. It writes plain files to out/ for
 * Capacitor (`output: "export"`), has no redirects (not allowed in an export; nobody has old links inside the
 * app) and runs without middleware.ts (scripts/build-app.mjs moves it aside for that build only).
 * Without GLIMZU_APP the web build below is exactly what it was.
 */
const APP_BUILD = process.env.GLIMZU_APP === "1";

const webConfig: NextConfig = {
  // Cloudflare's free plan has no image-resizing service, so serve images as-is.
  images: { unoptimized: true },
  async redirects() {
    return [...p1Redirects(), ...unitRedirects()];
  },
};

/**
 * The app build's own code (QA #36 M1). The website imports none of it, so glimzu.com gets no app code and no
 * @capacitor/*: "@/components/native/app-only" is a file of empty stand-ins, and the 4 shared client components are
 * the website's own files. Only this build swaps in the real app-only file and the app versions of those 4
 * (made by scripts/app-variants.mjs; this list must match its appAliases(), checked in scripts/tests/reminders.test.ts).
 */
const APP_ALIASES: Record<string, string> = {
  "@/components/native/app-only": "./components/native/app-only.app.tsx",
  "@/components/me/me-page": "./components/me/me-page.app-variant.tsx",
  "@/components/age/clear-device-button": "./components/age/clear-device-button.app-variant.tsx",
  "@/components/lab/project-lab": "./components/lab/project-lab.app-variant.tsx",
  "@/components/project/scam-tester": "./components/project/scam-tester.app-variant.tsx",
};

const appConfig: NextConfig = {
  images: { unoptimized: true },
  output: "export",
  // Read by lib/app-build.ts: phone-only code runs only in this build.
  env: { NEXT_PUBLIC_GLIMZU_APP: "1" },
  turbopack: { resolveAlias: APP_ALIASES },
};

const nextConfig: NextConfig = APP_BUILD ? appConfig : webConfig;

export default nextConfig;

// Lets `npm run dev` see Cloudflare bindings locally (none yet; ready for later).
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
initOpenNextCloudflareForDev();
