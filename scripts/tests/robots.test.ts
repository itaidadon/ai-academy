// robots.txt (public pages only), the sitemap pages, and the About page's file checks.
// Run: node --experimental-strip-types scripts/tests/robots.test.ts
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { AI_TRAINING_BOTS, COURSE_PATHS, PUBLIC_PATHS, robotsTxt, sitemapUrls } from "../../lib/robots.ts";
import { PRODUCT_NAME, SITE_URL } from "../../lib/brand.ts";
import { OPEN_PATHS, isOpenPath } from "../../lib/age-gate.ts";

let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : `\n     got  ${JSON.stringify(got)}\n     want ${JSON.stringify(want)}`}`);
};

const txt = robotsTxt(SITE_URL, PRODUCT_NAME);

// A small robots.txt reader that follows Google's rules: the most specific User-agent group applies
// (else "*"); the longest matching rule wins; Allow wins a tie; "*" = anything, "$" = end of address.
function groups(t: string) {
  const out: { agents: string[]; rules: { allow: boolean; path: string }[] }[] = [];
  let cur: (typeof out)[number] | null = null;
  let lastWasAgent = false;
  for (const raw of t.split("\n")) {
    const line = raw.replace(/#.*/, "").trim();
    if (!line) continue;
    const [k, ...rest] = line.split(":");
    const key = k.trim().toLowerCase();
    const val = rest.join(":").trim();
    if (key === "user-agent") {
      if (!cur || !lastWasAgent) out.push((cur = { agents: [], rules: [] }));
      cur.agents.push(val.toLowerCase());
      lastWasAgent = true;
    } else {
      lastWasAgent = false;
      if (cur && (key === "allow" || key === "disallow")) cur.rules.push({ allow: key === "allow", path: val });
    }
  }
  return out;
}
const toRe = (p: string) => new RegExp("^" + p.replace(/[.+?^{}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\\\$$|\$$/, "$"));
function allowed(agent: string, url: string) {
  const gs = groups(txt);
  const g = gs.find((x) => x.agents.includes(agent.toLowerCase())) ?? gs.find((x) => x.agents.includes("*"))!;
  let best: { allow: boolean; len: number } | null = null;
  for (const r of g.rules) {
    if (!r.path || !toRe(r.path).test(url)) continue;
    const len = r.path.length;
    if (!best || len > best.len || (len === best.len && r.allow)) best = { allow: r.allow, len };
  }
  return best ? best.allow : true;
}

const PUBLIC = ["/", "/about", "/privacy"];
const COURSE = ["/lessons/01-rules-vs-learning", "/lessons/images/poll-before.png", "/units/1", "/projects/p1-scam-message-detector", "/vault", "/vault#model", "/badges", "/?utm=x", "/some-new-page"];
for (const agent of ["Googlebot", "Bingbot", "DuckDuckBot"]) {
  eq(`${agent}: public pages allowed`, PUBLIC.map((u) => allowed(agent, u)), [true, true, true]);
  eq(`${agent}: course content (and anything else) disallowed`, COURSE.map((u) => allowed(agent, u)), COURSE.map(() => false));
}
eq("search engines may load the page's own styles/scripts and logo", ["/_next/static/css/a.css", "/brand/logo-mark.svg"].map((u) => allowed("Googlebot", u)), [true, true]);
eq("Google-Extended: public pages allowed", PUBLIC.map((u) => allowed("Google-Extended", u)), [true, true, true]);
eq("Google-Extended: course content disallowed", COURSE.map((u) => allowed("Google-Extended", u)), COURSE.map(() => false));
for (const bot of AI_TRAINING_BOTS) eq(`${bot}: nothing at all`, [...PUBLIC, ...COURSE].some((u) => allowed(bot, u)), false);
eq("the brief's AI-training crawlers are all listed", ["GPTBot", "CCBot", "ClaudeBot", "anthropic-ai", "PerplexityBot", "Bytespider", "Applebot-Extended", "meta-externalagent"].every((b) => (AI_TRAINING_BOTS as readonly string[]).includes(b)), true);
eq("Content-Signal: search=yes, ai-input=yes, ai-train=no (in the * group)", /User-agent: \*\nContent-Signal: search=yes, ai-input=yes, ai-train=no\n/.test(txt), true);
eq("the sitemap itself is readable by search engines and Google-Extended", ["Googlebot", "Bingbot", "Google-Extended"].map((a) => allowed(a, "/sitemap.xml")), [true, true, true]);
eq("...but not by AI-training crawlers", allowed("GPTBot", "/sitemap.xml"), false);
eq("sitemap line points to the live address", txt.includes(`Sitemap: ${SITE_URL}/sitemap.xml`), true);
// Brief #32: the live address is glimzu.com (Itai, Dec 8).
eq("the live address is https://glimzu.com (no trailing slash)", SITE_URL, "https://glimzu.com");
eq("robots.txt points to https://glimzu.com/sitemap.xml", txt.split("\n").filter((l) => l.startsWith("Sitemap:")), ["Sitemap: https://glimzu.com/sitemap.xml"]);
eq("sitemap lists the public pages on https://glimzu.com", sitemapUrls(SITE_URL), ["https://glimzu.com", "https://glimzu.com/about", "https://glimzu.com/privacy"]);
eq("no workers.dev address left in robots.txt or the sitemap", [txt, ...sitemapUrls(SITE_URL)].some((s) => s.includes("workers.dev")), false);
eq("course paths listed explicitly too", COURSE_PATHS.every((p) => txt.includes(`Disallow: ${p}`)), true);
eq("sitemap pages = public pages", [...PUBLIC_PATHS], PUBLIC);
eq("pages without the age question: /about and /privacy only", [...OPEN_PATHS].sort(), ["/about", "/privacy"]);
eq("age question on every other page", ["/", "/lessons/x", "/units/1", "/vault", "/badges", "/aboutx"].map(isOpenPath), [false, false, false, false, false, false]);

// --- content/about.md is checked in the build
const root = new URL("../../", import.meta.url).pathname;
const build = (fixtures: boolean) => {
  try {
    execFileSync("node", ["scripts/build-lessons.mjs"], { cwd: root, env: { ...process.env, AI_ACADEMY_FIXTURES: fixtures ? "1" : "" }, stdio: "pipe" });
    return "";
  } catch (e) {
    return String((e as { stderr?: Buffer }).stderr ?? e);
  }
};
eq("about.md builds", build(false), "");
const about = JSON.parse(fs.readFileSync(`${root}lib/about.generated.json`, "utf8"));
eq("about: title and summary", [about.title.length > 5, about.summary.length > 20, about.html.includes("<h2")], [true, true, true]);
fs.mkdirSync(`${root}content-fixtures`, { recursive: true });
fs.writeFileSync(`${root}content-fixtures/about.md`, '---\ntitle: "x"\ncolour: red\n---\nHello\n');
const err = build(true);
fs.rmSync(`${root}content-fixtures`, { recursive: true, force: true });
eq("about: unknown field fails", err.includes('unknown setting "colour"'), true);
eq("about: missing summary fails", err.includes('needs a "summary"'), true);
eq("normal build again", build(false), "");
console.log(fails ? `\n${fails} failed` : "\nAll robots tests passed");
process.exit(fails ? 1 : 0);
