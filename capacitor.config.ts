import type { CapacitorConfig } from "@capacitor/cli";

// The iPhone app (Brief #36), in ONE place. appName must match PRODUCT_NAME in lib/brand.ts (a test checks).
// appId (the bundle ID) is NOT confirmed by Itai yet. To change it before the first upload: change it here, run
// `npx cap sync ios`, and in Xcode set the same value under App → Signing & Capabilities → Bundle Identifier.
// After the first upload to App Store Connect it can never change for that app record.
const config: CapacitorConfig = {
  appId: "com.glimzu.app",
  appName: "Glimzu",
  // The app's pages are bundled inside the app (npm run build:app writes them to out/). Nothing loads from glimzu.com.
  webDir: "out",
  ios: {
    // Keep the pages clear of the notch / Dynamic Island and the home bar.
    contentInset: "always",
    // The light theme's background (BRAND_LIGHT in lib/brand.ts) behind the page while it loads.
    backgroundColor: "#F7F5F0",
  },
};

export default config;
