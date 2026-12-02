// The public About page: content/about.md -> lib/about.generated.json. Frontmatter: title, summary.
// Unknown or missing fields stop the build.
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { marked } from "marked";
import { root, useFixtures } from "./content-dirs.mjs";

const KEYS = new Set(["title", "summary"]);

export function buildAbout(need) {
  const file = "about.md";
  // Tests can swap in content-fixtures/about.md (only with AI_ACADEMY_FIXTURES=1).
  const fx = path.join(root, "content-fixtures", file);
  const full = useFixtures && fs.existsSync(fx) ? fx : path.join(root, "content", file);
  if (!need(fs.existsSync(full), "content", "about.md is missing (the public About page)")) return null;
  const { data, content } = matter(fs.readFileSync(full, "utf8"));
  for (const k of Object.keys(data)) need(KEYS.has(k), file, `unknown setting "${k}". Use: title, summary`);
  need(typeof data.title === "string" && data.title.trim(), file, 'needs a "title" (shown in the browser tab and search results)');
  need(typeof data.summary === "string" && data.summary.trim(), file, 'needs a "summary" (the page description for search results, about 1-2 sentences)');
  need(content.trim(), file, "has no text");
  return { title: String(data.title ?? "").trim(), summary: String(data.summary ?? "").trim(), html: marked.parse(content.trim()) };
}
