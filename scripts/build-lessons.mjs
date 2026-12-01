// Turns every markdown file in content/lessons into lib/lessons.generated.json.
// Runs automatically before `npm run dev`, `npm run build` and `npm run lint`.
// If a lesson file is missing something, the build stops with a plain-English message.
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { marked } from "marked";
import { readWidgets, keyPos, checkUnknownKeys } from "./widgets.mjs";
import { readRequires } from "./requires.mjs";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const lessonsDir = path.join(root, "content", "lessons");
const outFile = path.join(root, "lib", "lessons.generated.json");

const SECTIONS = { "core idea": "coreIdea", "how it breaks": "howItBreaks", "after the quiz": "afterQuiz", "go deeper": "goDeeper" };

const problems = [];
const need = (cond, file, msg) => { if (!cond) problems.push(`${file}: ${msg}`); return cond; };

// A line like <!-- widget: thresholdSlider --> in the body puts that widget (or sort) right there
// instead of its usual place. Add a number for the 2nd, 3rd... of the same kind: <!-- widget: trainTest 2 -->.
// Sorts: <!-- widget: tryIt --> and <!-- widget: breaksSort -->.
const MARKER = /^\s*<!--\s*widget:\s*([A-Za-z]+)(?:\s+(\d+))?\s*-->\s*$/;
/** In the built HTML a placed widget is this comment, which the lesson page swaps for the widget. */
const placedTag = (id) => `<!--placed:${id}-->`;
const SORT_IDS = { tryIt: "sort-try", breaksSort: "sort-breaks" };

const markerName = (id) => ({ "sort-try": "tryIt", "sort-breaks": "breaksSort" })[id] ?? id.replace(/-1$/, "").replace(/-(\d+)$/, " $1");

function splitSections(body, file, ids) {
  const out = { intro: "", coreIdea: "", howItBreaks: "", afterQuiz: "", goDeeper: "" };
  const placed = {};
  let current = "intro";
  for (const line of body.split("\n")) {
    const m = line.match(/^##\s+(.+?)\s*$/);
    if (m && SECTIONS[m[1].toLowerCase()]) { current = SECTIONS[m[1].toLowerCase()]; continue; }
    const w = line.match(MARKER);
    if (w) {
      const id = SORT_IDS[w[1]] ?? `${w[1]}-${w[2] ?? 1}`;
      if (need(ids.has(id), file, `"${line.trim()}" doesn't match any widget in this lesson (it has: ${[...ids].map(markerName).join(", ") || "none"})`)) {
        need(!placed[id], file, `"${line.trim()}" is used twice`);
        placed[id] = current;
      }
      out[current] += `\n\u0000${id}\u0000\n`;
      continue;
    }
    if (/<!--\s*widget/i.test(line)) need(false, file, `"${line.trim()}" looks like a widget marker but isn't written right. Use <!-- widget: thresholdSlider --> (on its own line)`);
    out[current] += line + "\n";
  }
  for (const k of Object.keys(out)) {
    const parts = out[k].split(/\u0000([^\u0000]+)\u0000/);
    // parts alternate: markdown, id, markdown, id, ...
    out[k] = parts.map((p, i) => (i % 2 ? placedTag(p) : p.trim() ? marked.parse(p.trim()) : "")).join("");
  }
  return { sections: out, placed };
}

const files = fs.readdirSync(lessonsDir).filter((f) => f.endsWith(".md")).sort();
const lessons = [];

for (const file of files) {
  const { data, content } = matter(fs.readFileSync(path.join(lessonsDir, file), "utf8"));
  const slug = file.replace(/\.md$/, "");
  checkUnknownKeys(data, file, need);
  need(typeof data.title === "string" && data.title, file, 'needs a "title"');
  need(Number.isFinite(data.minutes), file, 'needs "minutes" (a number)');
  need(Number.isFinite(data.order), file, 'needs "order" (a number)');

  // Sorting games: tryIt opens the lesson; breaksSort sits after "How it breaks". Same shape.
  const readSort = (key, t) => {
    if (!t) return null;
    const binKeys = Object.keys(t.bins ?? {});
    need(binKeys.length >= 2 && binKeys.length <= 4, file, `${key} needs 2, 3 or 4 "bins"`);
    need(Array.isArray(t.items) && t.items.length > 0, file, `${key} needs "items"`);
    (t.items ?? []).forEach((it, i) => {
      need(it.text, file, `${key} item ${i + 1} needs "text"`);
      need(binKeys.includes(it.answer), file, `${key} item ${i + 1} has answer "${it.answer}", which isn't one of the bins (${binKeys.join(", ")})`);
      need(it.why, file, `${key} item ${i + 1} needs a "why" (every card shows an explanation)`);
    });
    return {
      pos: keyPos(data, key) * 100,
      title: t.title ?? "",
      prompt: t.prompt ?? "",
      bins: binKeys.map((k) => ({ key: k, label: t.bins[k] })),
      items: (t.items ?? []).map((it, i) => ({ id: String(i), text: it.text, answer: it.answer, why: it.why ?? "" })),
    };
  };
  const tryIt = readSort("tryIt", data.tryIt);
  if (data.breaksSort) need(!data.breaksSort.place || data.breaksSort.place === "breaks", file, 'breaksSort always sits after "How it breaks": use "place: breaks" or leave "place" out');
  const breaksSort = readSort("breaksSort", data.breaksSort);

  const quiz = (data.quiz ?? []).map((q, i) => {
    const n = i + 1;
    need(q.question, file, `quiz question ${n} needs "question"`);
    if (q.type === "text") {
      need(Array.isArray(q.answers) && q.answers.length > 0, file, `quiz question ${n} (text) needs "answers"`);
      need(q.explanation, file, `quiz question ${n} (text) needs "explanation"`);
      return { id: String(i), type: "text", question: q.question, answers: (q.answers ?? []).map(String), explanation: q.explanation ?? "" };
    }
    need(Array.isArray(q.options) && q.options.some((o) => o.correct), file, `quiz question ${n} needs options with at least one "correct: true"`);
    (q.options ?? []).forEach((o, j) => need(o.why, file, `quiz question ${n}, option ${j + 1} needs a "why" (every answer shows an explanation)`));
    return { id: String(i), type: "choice", question: q.question, options: (q.options ?? []).map((o, j) => ({ id: String(j), text: o.text, correct: !!o.correct, why: o.why ?? "" })) };
  });

  // Published lessons must follow the approved quiz rules. Drafts (demos) are exempt.
  if (data.draft !== true) {
    need(quiz.length === 3, file, `needs exactly 3 quiz questions (it has ${quiz.length})`);
    need(
      quiz.some((q) => q.type === "text" && q.answers.length >= 2),
      file,
      'needs at least 1 typed quiz question ("type: text") that lists 2 or more accepted "answers"'
    );
  }

  // draft: true keeps a lesson off the home page; its address still works (for QA).
  need(data.draft === undefined || typeof data.draft === "boolean", file, '"draft" must be true or false');
  const widgets = readWidgets(data, file, need);

  // Optional box after the quiz: frontmatter `afterQuiz:` (markdown) and/or a body section "## After the quiz".
  need(data.afterQuiz === undefined || typeof data.afterQuiz === "string", file, '"afterQuiz" must be text (markdown)');
  const ids = new Set([...widgets.map((w) => w.id), ...(tryIt ? ["sort-try"] : []), ...(breaksSort ? ["sort-breaks"] : [])]);
  const { sections, placed } = splitSections(content, file, ids);
  const afterQuizParts = [data.afterQuiz ? marked.parse(String(data.afterQuiz).trim()) : "", sections.afterQuiz].filter(Boolean);
  sections.afterQuiz = afterQuizParts.join("\n");

  // requires: [lesson numbers] this lesson needs first. Checked against the other lessons below.
  const requires = readRequires(data.requires, file, need);

  lessons.push({ slug, file, title: data.title, minutes: data.minutes, order: data.order, summary: data.summary ?? "", draft: data.draft === true, requires, placed, tryIt, breaksSort, widgets, quiz, ...sections });
}

// Every lesson a lesson needs must exist, be published and come earlier.
const byOrder = new Map(lessons.map((l) => [l.order, l]));
need(byOrder.size === lessons.length, "content/lessons", 'two lessons share the same "order" number');
for (const l of lessons) {
  for (const n of l.requires) {
    const r = byOrder.get(n);
    if (!need(r, l.file, `"requires" lists lesson ${n}, but there is no lesson ${n}`)) continue;
    need(!r.draft, l.file, `"requires" lists lesson ${n}, which is a draft (not on the home page)`);
    need(n < l.order, l.file, `"requires" lists lesson ${n}, which isn't earlier than this lesson (${l.order})`);
  }
}
for (const l of lessons) delete l.file;

if (problems.length) {
  console.error("\nLesson files need fixing:\n  - " + problems.join("\n  - ") + "\n");
  process.exit(1);
}

lessons.sort((a, b) => a.order - b.order);
fs.writeFileSync(outFile, JSON.stringify(lessons, null, 2));
const drafts = lessons.filter((l) => l.draft).length;
console.log(`Built ${lessons.length} lesson(s)${drafts ? ` (${drafts} draft)` : ""} -> lib/lessons.generated.json`);
