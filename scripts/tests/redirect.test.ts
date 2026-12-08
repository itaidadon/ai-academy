// Brief #32: the old workers.dev address sends visitors to https://glimzu.com (lib/redirect.ts, used by middleware.ts).
// Only that exact host: Cloudflare preview links (other *.workers.dev hosts) must keep working.
// Run: node --experimental-strip-types scripts/tests/redirect.test.ts
import { OLD_HOST, canonicalRedirect } from "../../lib/redirect.ts";
import { SITE_URL } from "../../lib/brand.ts";

let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : `\n     got  ${JSON.stringify(got)}\n     want ${JSON.stringify(want)}`}`);
};
const go = (host: string, path = "/", search = "") => canonicalRedirect(host, path, search, SITE_URL);

eq("the live address is glimzu.com", SITE_URL, "https://glimzu.com");
eq("the old address is the one Itai approved redirecting", OLD_HOST, "ai-academy.itaidadon.workers.dev");
// Redirects: path and query kept
eq("old address, home → glimzu.com/", go("ai-academy.itaidadon.workers.dev"), "https://glimzu.com/");
eq("old address keeps the path", go("ai-academy.itaidadon.workers.dev", "/lessons/01-rules-vs-learning"), "https://glimzu.com/lessons/01-rules-vs-learning");
eq("old address keeps path and query", go("ai-academy.itaidadon.workers.dev", "/units/1", "?x=1&y=two"), "https://glimzu.com/units/1?x=1&y=two");
// Cloudflare previews: <version id prefix>-<worker>.<subdomain>.workers.dev and <branch alias>-<worker>.<subdomain>.workers.dev
eq("a version preview host is NOT redirected", go("a1b2c3d4-ai-academy.itaidadon.workers.dev", "/about"), null);
eq("a branch preview host is NOT redirected", go("brand-logo-ai-academy.itaidadon.workers.dev", "/lessons/01-rules-vs-learning", "?x=1"), null);
eq("another Worker on workers.dev is NOT redirected", go("other-app.itaidadon.workers.dev"), null);
eq("old address with a trailing dot still redirects", go("ai-academy.itaidadon.workers.dev.", "/about"), "https://glimzu.com/about");
eq("host case and port don't matter", go("AI-ACADEMY.itaidadon.WORKERS.DEV:443", "/privacy"), "https://glimzu.com/privacy");
eq("www.glimzu.com → glimzu.com", go("www.glimzu.com", "/vault", "?a=b"), "https://glimzu.com/vault?a=b");
// No redirect
for (const h of ["glimzu.com", "GLIMZU.com", "glimzu.com:443", "localhost", "localhost:8788", "127.0.0.1", "127.0.0.1:8801", "[::1]:3000", ""])
  eq(`no redirect for '${h}'`, go(h, "/about", "?q=1"), null);
eq("a lookalike is not redirected (workers.dev must be the end of the name)", go("workers.dev.example.com"), null);
eq("another site is left alone", go("example.com"), null);

console.log(fails ? `\n${fails} failed` : "\nAll redirect tests passed");
process.exit(fails ? 1 : 0);
