// The product's name, in ONE place. Everything learners see reads it from here.
// "Glimzu" (say "GLIM-zoo") is the final name (Itai, Dec 7); it replaced the earlier working names.
// To rename again, change this one line.
//
// Not renamed on purpose: the storage keys ("ai-academy:..."), the GitHub repo and the Worker's name
// ("ai-academy", which still answers on its workers.dev address). Changing the keys would wipe every
// tester's saved progress.
export const PRODUCT_NAME = "Glimzu";

/**
 * The live address (Brief #32: glimzu.com, connected to the Worker by Itai on Dec 8). Used for robots.txt,
 * the sitemap, canonical links and metadataBase in app/layout.tsx. No trailing slash.
 */
export const SITE_URL = "https://glimzu.com";

/** One line about the app: the page description and the web manifest's. */
export const SITE_DESCRIPTION = "Short, hands-on lessons that explain how AI works. For curious people 13+.";

/**
 * The logo (Itai's fox, Brief #31), also in ONE place. Files in public/brand/:
 * - logo-mark.svg: the fox alone, next to the name in the header.
 * - favicon.svg: the fox on Itai's light tile (the tab icon); favicon-16/32.png are PNG copies for older browsers.
 * - apple-touch-icon.png (iPhone home screen), icon-192/512.png and maskable-512.png (web manifest).
 * The PNGs are drawn from favicon.svg and tools/brand/src-*.svg. To change any of them, swap the SVG (keep
 * the name) and run `python3 tools/brand/render-icons.py`; it remakes every PNG and records which sources
 * they came from (the brand test checks that record, so a new SVG can't keep old PNGs).
 */
export const LOGO_MARK = "/brand/logo-mark.svg";
export const FAVICON_SVG = "/brand/favicon.svg";
export const FAVICON_32 = "/brand/favicon-32.png";
export const FAVICON_16 = "/brand/favicon-16.png";
export const APPLE_TOUCH_ICON = "/brand/apple-touch-icon.png";
export const ICON_192 = "/brand/icon-192.png";
export const ICON_512 = "/brand/icon-512.png";
export const MASKABLE_512 = "/brand/maskable-512.png";
/** Itai's tile colour: the light theme's background, and the manifest's colours (splash screen, title bar). */
export const BRAND_LIGHT = "#F7F5F0";
