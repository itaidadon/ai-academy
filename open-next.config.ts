// OpenNext config for Cloudflare Workers.
// Every page in v1 is built ahead of time (static), so we serve the cache
// straight from the Worker's static assets. No R2 bucket or paid add-on needed.
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
  enableCacheInterception: true,
});
