// robots.txt (Itai, Dec 1 7:48pm: public pages only). Pure, so it can be tested.
//
// - Only the home page, /about and /privacy are open to crawlers. Course content (lessons, unit
//   summaries, projects, vault, badges) stays out, because lesson text is in the page HTML even
//   behind the age question. Course pages are also marked noindex (second layer).
// - Google-Extended (Google's token for Gemini training and grounding) gets the same public pages.
// - Known AI-training crawlers get nothing.
// - Content-Signal (Cloudflare's Content Signals Policy): search yes, AI answers yes, AI training no.
//
// Syntax sources (also in the README): Google's robots.txt spec (Allow/Disallow, longest match wins,
// "$" = end of the address), Google's Google-Extended token docs, and contentsignals.org.

/** Pages anyone (and any allowed crawler) may read. "/$" means the home page exactly. */
export const PUBLIC_PATHS = ["/", "/about", "/privacy"] as const;

/** The sitemap's addresses: the public pages on the live site (the home page without a trailing slash). */
export const sitemapUrls = (base: string) => PUBLIC_PATHS.map((p) => (p === "/" ? base : `${base}${p}`));
/** Course content: never for crawlers. */
export const COURSE_PATHS = ["/lessons/", "/units/", "/projects/", "/course", "/lab/", "/builds", "/vault", "/badges"] as const;
/** AI-training crawlers that get nothing at all. */
export const AI_TRAINING_BOTS = [
  "GPTBot",
  "CCBot",
  "ClaudeBot",
  "anthropic-ai",
  "PerplexityBot",
  "Bytespider",
  "Applebot-Extended",
  "meta-externalagent",
  "cohere-ai",
  "cohere-training-data-crawler",
  "Diffbot",
  "Omgilibot",
  "AI2Bot",
  "Timpibot",
] as const;

const publicRules = (assets: boolean) => [
  "Allow: /$",
  "Allow: /about",
  "Allow: /privacy",
  "Allow: /sitemap.xml",
  // Search engines need the page's own styles and scripts to see the public pages properly.
  ...(assets ? ["Allow: /_next/static/", "Allow: /brand/"] : []),
  ...COURSE_PATHS.map((p) => `Disallow: ${p}`),
  "Disallow: /",
];

export function robotsTxt(siteUrl: string, name: string): string {
  return [
    `# robots.txt for ${name}. Public pages only: the home page, /about and /privacy.`,
    "# Course content (lessons, unit summaries, projects, vault, badges) is not for crawlers.",
    "",
    "User-agent: *",
    "Content-Signal: search=yes, ai-input=yes, ai-train=no",
    ...publicRules(true),
    "",
    "# Google's token for Gemini (training and grounding): the same public pages only.",
    "User-agent: Google-Extended",
    ...publicRules(false),
    "",
    "# AI-training crawlers: nothing.",
    ...AI_TRAINING_BOTS.map((b) => `User-agent: ${b}`),
    "Disallow: /",
    "",
    `Sitemap: ${siteUrl}/sitemap.xml`,
    "",
  ].join("\n");
}
