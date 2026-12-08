// The product's name, in ONE place. Everything learners see reads it from here.
// Final name: Glimzu (say "GLIM-zoo"), Brief #29, Dec 7. The earlier working names are listed in the
// README only; scripts/tests/brand.test.ts fails if any of them comes back into the app.
//
// Not renamed on purpose: the storage keys ("ai-academy:..."), the GitHub repo and the workers.dev
// address. Changing the keys would wipe every tester's saved progress.
export const PRODUCT_NAME = "Glimzu";

/**
 * The live address (for robots.txt and the sitemap). The workers.dev name is kept on purpose (see above).
 * Change to the glimzu domain only once Itai has connected it (Brief #29: not yet).
 */
export const SITE_URL = "https://ai-academy.itaidadon.workers.dev";

/**
 * The logo mark, also in ONE place: swap the file public/brand/logo-mark.svg (keep the name) and run
 * `python3 tools/brand/make-icons.py` to remake the apple-touch PNG from it. Used as the site icon.
 * The header shows a plain text wordmark instead (components/brand/brand-mark.tsx) until a Glimzu
 * mark is supplied: the current file is the old placeholder mark.
 */
export const LOGO_MARK = "/brand/logo-mark.svg";
export const APPLE_TOUCH_ICON = "/brand/apple-touch-icon.png";
