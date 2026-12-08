// Brief #32 (Itai, Dec 8 9:12am): visitors on the old workers.dev address go to the live site.
// Pure, so the Node test can check it; middleware.ts calls it for every request.
//
// - The old address, exactly ai-academy.itaidadon.workers.dev → 301 to SITE_URL, same path and query.
// - www.<live host> → the live host (in case www is ever connected).
// - Anything else → no redirect. That includes the live host, localhost and 127.0.0.1 (so local servers and QA
//   work) and every OTHER *.workers.dev host: Cloudflare branch and version previews live on
//   <prefix>-ai-academy.itaidadon.workers.dev and must stay viewable (QA fix, Itai approved the old address only).

/** The old live address (before glimzu.com). Only this exact host is redirected. */
export const OLD_HOST = "ai-academy.itaidadon.workers.dev";

/** Where to send a request for `host` + `path` + `search`, or null to serve it as is. `host` may include a port. */
export function canonicalRedirect(host: string, path: string, search: string, siteUrl: string): string | null {
  const name = host.trim().toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "");
  const live = new URL(siteUrl);
  if (!name || name === live.hostname) return null;
  if (name === OLD_HOST || name === `www.${live.hostname}`) {
    const p = path.startsWith("/") ? path : `/${path}`;
    const q = search && !search.startsWith("?") ? `?${search}` : search;
    return `${live.origin}${p}${q}`;
  }
  return null;
}
