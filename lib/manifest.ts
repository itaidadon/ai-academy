// The web manifest (Brief #31). Pure, so the Node test can check it; app/manifest.ts serves it at
// /manifest.webmanifest and Next adds the <link rel="manifest">. It lets phones add the app to the home
// screen with Itai's fox. The name comes from lib/brand.ts: never type it here.
import type { MetadataRoute } from "next";
import { BRAND_LIGHT, ICON_192, ICON_512, MASKABLE_512, PRODUCT_NAME, SITE_DESCRIPTION } from "./brand.ts";

export function webManifest(): MetadataRoute.Manifest {
  return {
    name: PRODUCT_NAME,
    short_name: PRODUCT_NAME,
    description: SITE_DESCRIPTION,
    start_url: "/",
    display: "standalone",
    background_color: BRAND_LIGHT,
    theme_color: BRAND_LIGHT,
    icons: [
      { src: ICON_192, sizes: "192x192", type: "image/png", purpose: "any" },
      { src: ICON_512, sizes: "512x512", type: "image/png", purpose: "any" },
      // Android crops this one to a circle or rounded shape; the fox stays inside the safe zone (37% of 40%).
      { src: MASKABLE_512, sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
