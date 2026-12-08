// The product's name, in ONE place. Everything learners see reads it from here.
// "Glimzu" (say "GLIM-zoo") is the final name (Itai, Dec 7); it replaced the earlier working names.
// To rename again, change this one line.
//
// Not renamed on purpose: the storage keys ("ai-academy:..."), the GitHub repo and the workers.dev
// address. Changing the keys would wipe every tester's saved progress.
export const PRODUCT_NAME = "Glimzu";

/**
 * The logo mark, also in ONE place: swap the file public/brand/logo-mark.svg (keep the name) and run
 * `python3 tools/brand/make-icons.py` to remake the apple-touch PNG from it. Used as the site icon
 * and next to the name in the header.
 */
/** The live address (for robots.txt and the sitemap). The workers.dev name is kept on purpose (see above). */
export const SITE_URL = "https://ai-academy.itaidadon.workers.dev";

export const LOGO_MARK = "/brand/logo-mark.svg";
export const APPLE_TOUCH_ICON = "/brand/apple-touch-icon.png";
