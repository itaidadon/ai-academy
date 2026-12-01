// The Word vault: content/glossary.md (frontmatter `terms:`), built into lib/glossary.generated.json.
// Each term is tied to the running id of the lesson that teaches it. Terms whose lesson is in a hidden
// (draft) unit are left out. Problems stop the build with a plain message.
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { root, useFixtures } from "./content-dirs.mjs";

const TOP = new Set(["terms"]);
const TERM = new Set(["term", "lesson", "short", "example"]);
const slugify = (s) => s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-");

/** lessons: the built lessons (with order, label, unit, draft, slug, title). draftUnits: unit numbers hidden by draft: true. */
export function buildGlossary(lessons, draftUnits, need, hiddenLessons = new Set()) {
  const file = "glossary.md";
  // Tests can swap in content-fixtures/glossary.md (only with AI_ACADEMY_FIXTURES=1).
  const fx = path.join(root, "content-fixtures", file);
  const full = useFixtures && fs.existsSync(fx) ? fx : path.join(root, "content", file);
  if (!fs.existsSync(full)) return [];
  const { data } = matter(fs.readFileSync(full, "utf8"));
  for (const k of Object.keys(data)) need(TOP.has(k), file, `unknown setting "${k}" at the top of the file`);
  if (!need(Array.isArray(data.terms), file, 'needs a "terms:" list')) return [];
  const seen = new Set();
  const out = [];
  data.terms.forEach((t, i) => {
    const where = `${file} (term ${i + 1}${t?.term ? `, "${t.term}"` : ""})`;
    if (!need(t && typeof t === "object", where, "each term needs term, lesson and short")) return;
    for (const k of Object.keys(t)) need(TERM.has(k), where, `unknown setting "${k}". Use: term, lesson, short, example`);
    const okTerm = need(typeof t.term === "string" && t.term.trim(), where, 'needs "term"');
    const okShort = need(typeof t.short === "string" && t.short.trim(), where, 'needs "short" (the refresher, one or two sentences)');
    const okEx = need(t.example === undefined || (typeof t.example === "string" && t.example.trim()), where, '"example" must be text');
    if (!okTerm || !okShort || !okEx) return;
    const key = String(t.term ?? "").trim().toLowerCase();
    need(!seen.has(key), where, `"${t.term}" is listed twice`);
    seen.add(key);
    if (!need(Number.isInteger(t.lesson), where, '"lesson" must be a running lesson number, like 9 for lesson 2.1')) return;
    if (hiddenLessons.has(t.lesson)) return; // its unit isn't released yet
    const l = lessons.find((x) => x.order === t.lesson);
    if (!need(l, where, `"lesson: ${t.lesson}" doesn't exist`)) return;
    if (draftUnits.has(l.unit)) return; // a hidden unit: its words wait with it
    if (!need(!l.draft, where, `"lesson: ${t.lesson}" is a draft lesson (not on the home page)`)) return;
    out.push({ id: slugify(t.term), term: t.term.trim(), lesson: l.order, label: l.label, unit: l.unit, short: t.short.trim(), example: (t.example ?? "").trim() });
  });
  const ids = new Set();
  for (const t of out) {
    need(!ids.has(t.id), file, `two terms make the same address "${t.id}"; rename one`);
    ids.add(t.id);
  }
  return out.sort((a, b) => a.lesson - b.lesson || a.term.localeCompare(b.term));
}
