// Brief #32 (Itai, Dec 8 9:12am): visitors on the old workers.dev address go to the live site.
// Pure, so the Node test can check it; proxy.ts calls it for every request.
//
// - Any *.workers.dev host (the old ai-academy.itaidadon.workers.dev address) → 301 to SITE_URL, same path and query.
// - www.<live host> → the live host (in case www is ever connected).
// - Anything else (the live host, localhost, 127.0.0.1, other dev hosts) → no redirect, so local servers and QA work.

/** Where to send a request for `host` + `path` + `search`, or null to serve it as is. `host` may include a port. */
export function canonicalRedirect(host: string, path: string, search: string, siteUrl: string): string | null {
  const name = host.trim().toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "");
  const live = new URL(siteUrl);
  if (!name || name === live.hostname) return null;
  if (name.endsWith(".workers.dev") || name === `www.${live.hostname}`) {
    const p = path.startsWith("/") ? path : `/${path}`;
    const q = search && !search.startsWith("?") ? `?${search}` : search;
    return `${live.origin}${p}${q}`;
  }
  return null;
}
