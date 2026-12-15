// Turns every markdown file in content/lessons into lib/lessons.generated.json,
// and the unit files in content/units into lib/units.generated.json.
// Runs automatically before `npm run dev`, `npm run build` and `npm run lint`.
// If a lesson file is missing something, the build stops with a plain-English message.
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { marked } from "marked";
import { readWidgets, keyPos, checkUnknownKeys, checkPhotos, photoCredits } from "./widgets.mjs";
import { readRequires } from "./requires.mjs";
import { readQuiz } from "./quiz.mjs";
import { readLabSteps } from "./lab.mjs";
import { loadDiagram, loadSvg } from "./svg.mjs";
import { buildUnits, draftUnitNumbers, hiddenLessons, unreleased } from "./units.mjs";
import { buildGlossary } from "./glossary.mjs";
import { buildAbout } from "./about.mjs";
import { audienceHtml, audienceLine, checkFrontmatter, liftListItems } from "./audience.mjs";
import { contentFiles, root, useFixtures } from "./content-dirs.mjs";

const outFile = path.join(root, "lib", "lessons.generated.json");
const unitsFile = path.join(root, "lib", "units.generated.json");
const glossaryFile = path.join(root, "lib", "glossary.generated.json");
const aboutFile = path.join(root, "lib", "about.generated.json");
const TESTER_PANELS = ["messages", "rules", "learn", "try", "card"];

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

// A line like <!-- image: poll-before.png — a working poll with one question --> shows that picture
// from public/lessons/images/, with the words after the dash as its alt text (what screen readers say).
const IMAGE = /^\s*<!--\s*image:\s*(\S+)\s+[—–-]\s+(.+?)\s*-->\s*$/;
const IMAGE_DIR = path.join(root, "public", "lessons", "images");
const IMAGE_MAX = 150 * 1024;
const escAttr = (v) => String(v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Width and height of a PNG, from its header (so the page doesn't jump when it loads). */
function pngSize(buf) {
  if (buf.length < 24 || buf.toString("ascii", 1, 4) !== "PNG") return null;
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
}

function imageHtml(name, alt, file) {
  if (!need(/^[a-z0-9-]+\.png$/.test(name), file, `image "${name}": use a .png name with lowercase letters, numbers and dashes`)) return "";
  const full = path.join(IMAGE_DIR, name);
  if (!need(fs.existsSync(full), file, `image "${name}" isn't in public/lessons/images/`)) return "";
  const buf = fs.readFileSync(full);
  need(buf.length <= IMAGE_MAX, file, `image "${name}" is ${Math.round(buf.length / 1024)} KB; keep pictures at 150 KB or under`);
  const size = pngSize(buf);
  if (!need(size, file, `image "${name}" isn't a PNG file`)) return "";
  // Pictures are saved at 2x (sharp on phones and retina screens); they show at half that size, or narrower on small screens.
  return `<figure class="lesson-image"><img src="/lessons/images/${name}" alt="${escAttr(alt)}" width="${Math.round(size.w / 2)}" height="${Math.round(size.h / 2)}" loading="lazy" decoding="async"></figure>`;
}

// Lesson diagrams (units 3-4): content/diagrams/diagrams.json says which lesson, which section and
// which paragraph each goes after (or before), so the Writer's lesson files stay as written.
const DIAGRAM_DIR = path.join(root, "content", "diagrams");
const DIAGRAMS = fs.existsSync(path.join(DIAGRAM_DIR, "diagrams.json")) ? JSON.parse(fs.readFileSync(path.join(DIAGRAM_DIR, "diagrams.json"), "utf8")) : [];
const DIAGRAMS_PLACED = new Set();
const plain = (html) => html.replace(/<[^>]+>/g, "").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&").trim();

function placeDiagrams(order, sections, file) {
  for (const d of DIAGRAMS.filter((x) => x.lesson === order)) {
    const anchor = d.after ?? d.before;
    const html = sections[d.section] ?? "";
    const paras = [...html.matchAll(/<p>[\s\S]*?<\/p>/g)];
    const hit = paras.find((m) => plain(m[0]).startsWith(anchor));
    if (!need(hit, file, `diagram "${d.file}": no paragraph in "${d.section}" starts with "${anchor}" (content/diagrams/diagrams.json)`)) continue;
    const svg = loadDiagram(DIAGRAM_DIR, d.file, file, need);
    if (!svg) continue;
    const fig = `<figure class="lesson-diagram">${svg}<figcaption>${escAttr(d.caption)}</figcaption></figure>`;
    const at = d.after ? hit.index + hit[0].length : hit.index;
    sections[d.section] = html.slice(0, at) + fig + html.slice(at);
    DIAGRAMS_PLACED.add(d.file);
  }
}

const markerName = (id) => ({ "sort-try": "tryIt", "sort-breaks": "breaksSort" })[id] ?? id.replace(/-1$/, "").replace(/-(\d+)$/, " $1");

function splitSections(body, file, ids) {
  const out = { intro: "", coreIdea: "", howItBreaks: "", afterQuiz: "", goDeeper: "" };
  const placed = {};
  let current = "intro";
  // Audience blocks (Brief #34, scripts/audience.mjs): one block can't cross a "## " heading or hold a widget.
  const aud = { open: null, line: "" };
  for (const line of body.split("\n")) {
    const m = line.match(/^##\s+(.+?)\s*$/);
    if (m && SECTIONS[m[1].toLowerCase()]) {
      need(!aud.open, file, `"${aud.line}" isn't closed before "## ${m[1]}". Add a <!-- /audience --> line before the heading`);
      aud.open = null;
      current = SECTIONS[m[1].toLowerCase()];
      continue;
    }
    const a = audienceLine(line, aud, file, need);
    if (a.kind !== "line") {
      out[current] += a.html;
      continue;
    }
    const w = line.match(MARKER);
    if (w) {
      need(!aud.open, file, `"${line.trim()}" is inside an audience block ("${aud.line}"). Put widgets outside audience blocks`);
      const id = SORT_IDS[w[1]] ?? `${w[1]}-${w[2] ?? 1}`;
      if (need(ids.has(id), file, `"${line.trim()}" doesn't match any widget in this lesson (it has: ${[...ids].map(markerName).join(", ") || "none"})`)) {
        need(!placed[id], file, `"${line.trim()}" is used twice`);
        placed[id] = current;
      }
      out[current] += `\n\u0000${id}\u0000\n`;
      continue;
    }
    const img = line.match(IMAGE);
    if (img) {
      out[current] += `\n${imageHtml(img[1], img[2], file)}\n\n`;
      continue;
    }
    if (/<!--\s*image/i.test(line)) {
      need(false, file, `"${line.trim()}" looks like a picture line but isn't written right. Use <!-- image: name.png — what the picture shows --> (on its own line)`);
      continue;
    }
    if (/<!--\s*widget/i.test(line)) need(false, file, `"${line.trim()}" looks like a widget marker but isn't written right. Use <!-- widget: thresholdSlider --> (on its own line)`);
    out[current] += a.html + "\n";
  }
  need(!aud.open, file, `"${aud.line}" is never closed. Add a <!-- /audience --> line after the text`);
  for (const k of Object.keys(out)) {
    const parts = out[k].split(/\u0000([^\u0000]+)\u0000/);
    // parts alternate: markdown, id, markdown, id, ...
    out[k] = parts.map((p, i) => (i % 2 ? placedTag(p) : p.trim() ? liftListItems(marked.parse(p.trim())) : "")).join("");
  }
  return { sections: out, placed };
}

const ICON_DIR = path.join(root, "content", "icons");
const lessons = [];

for (const { file, full } of contentFiles("lessons")) {
  const { data, content } = matter(fs.readFileSync(full, "utf8"));
  const slug = file.replace(/\.md$/, "");
  checkUnknownKeys(data, file, need);
  checkFrontmatter(data, file, need);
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
      // icon: an SVG from content/icons/ (Brief #22), checked here and inlined so it follows the theme.
      // File order here; the page shows them in a fresh random order on each load (components/lesson/try-it-sort.tsx).
      items: (t.items ?? []).map((it, i) => ({
        id: String(i),
        text: it.text,
        answer: it.answer,
        why: it.why ?? "",
        icon: it.icon ? String(it.icon) : "",
        iconSvg: it.icon ? loadSvg(ICON_DIR, String(it.icon), file, need, `${key} item ${i + 1}: icon`) : "",
      })),
    };
  };
  const tryIt = readSort("tryIt", data.tryIt);
  if (data.breaksSort) need(!data.breaksSort.place || data.breaksSort.place === "breaks", file, 'breaksSort always sits after "How it breaks": use "place: breaks" or leave "place" out');
  const breaksSort = readSort("breaksSort", data.breaksSort);

  const quiz = readQuiz(data.quiz, file, need);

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

  // The Scam Rule Tester inside a lesson (unit 3). Its settings come from the unit; see units.mjs.
  if (data.scamTester) {
    const t = data.scamTester;
    need(t.place === undefined || t.place === "try" || t.place === "breaks", file, 'scamTester "place" must be try or breaks (or use a <!-- widget: scamTester --> line)');
    need(t.panel === undefined || TESTER_PANELS.includes(t.panel), file, `scamTester "panel" must be one of: ${TESTER_PANELS.join(", ")}`);
    need(t.steps === undefined || (Array.isArray(t.steps) && t.steps.every((x) => typeof x === "string")), file, 'scamTester "steps" must be a list of prompt names, like [prompt]');
    need(t.checklist === undefined || (Array.isArray(t.checklist) && t.checklist.every(Number.isInteger)), file, 'scamTester "checklist" must be a list of numbers, like [1, 3]');
    widgets.push({
      kind: "scamTester",
      id: "scamTester-1",
      pos: keyPos(data, "scamTester") * 100,
      place: t.place ?? "try",
      panel: t.panel ?? "messages",
      steps: t.steps ?? [],
      checklist: t.checklist ?? [],
      catchUpRaw: t.catchUp ?? {},
    });
    widgets.sort((x, y) => x.pos - y.pos);
  }

  // Optional box after the quiz: frontmatter `afterQuiz:` (markdown) and/or a body section "## After the quiz".
  need(data.afterQuiz === undefined || typeof data.afterQuiz === "string", file, '"afterQuiz" must be text (markdown)');
  const ids = new Set([...widgets.map((w) => w.id), ...(tryIt ? ["sort-try"] : []), ...(breaksSort ? ["sort-breaks"] : [])]);
  const { sections, placed } = splitSections(content, file, ids);
  placeDiagrams(data.order, sections, file);
  const afterQuizParts = [data.afterQuiz ? audienceHtml(data.afterQuiz, `${file} (afterQuiz)`, need, (m) => marked.parse(m)) : "", sections.afterQuiz].filter(Boolean);
  sections.afterQuiz = afterQuizParts.join("\n");

  // requires: [lesson numbers] this lesson needs first. Checked against the other lessons below.
  const requires = readRequires(data.requires, file, need);
  const labSteps = readLabSteps(data.labSteps, file, need);

  // "Up next" line for the lesson-end sheet (Brief #35): about the next lesson in course order. Short and plain.
  need(data.upNext === undefined || (typeof data.upNext === "string" && data.upNext.trim().length > 0 && data.upNext.length <= 90 && !/[\r\n]/.test(data.upNext.trim())), file, '"upNext" must be one line of text, 90 characters or fewer');
  need(data.draft === true || typeof data.upNext === "string", file, 'needs "upNext": one line about the next lesson, for the lesson-end sheet');
  // Optional heading for the "How it breaks" box (spoiler fix, Dec 14). Set it when the box holds an activity
  // and "How it breaks" would give away what the learner should find out. The box then gets a neutral icon and style.
  need(data.breaksHeading === undefined || (typeof data.breaksHeading === "string" && data.breaksHeading.trim().length > 0 && data.breaksHeading.trim().length <= 30 && !/[\r\n]/.test(data.breaksHeading.trim())), file, '"breaksHeading" must be one line of text, 30 characters or fewer');
  need(data.breaksHeading === undefined || typeof data.breaksHeading !== "string" || !!sections.howItBreaks, file, '"breaksHeading" is set, but the lesson has no "## How it breaks" section');
  lessons.push({ slug, file, unitField: data.unit, premiumField: data.premium, title: data.title, minutes: data.minutes, order: data.order, summary: data.summary ?? "", upNext: typeof data.upNext === "string" ? data.upNext.trim() : "", breaksHeading: typeof data.breaksHeading === "string" ? data.breaksHeading.trim() : "", draft: data.draft === true, requires, placed, tryIt, breaksSort, widgets, quiz, labSteps, ...sections });
}

const units = buildUnits(lessons, need);

// Every lesson a lesson needs must exist, be published and come earlier.
const byOrder = new Map(lessons.map((l) => [l.order, l]));
need(byOrder.size === lessons.length, "content/lessons", 'two lessons share the same "order" number');
for (const l of lessons) {
  for (const n of l.requires) {
    const r = byOrder.get(n);
    if (!need(!hiddenLessons.has(n), l.file, `"requires" lists lesson ${n}, whose unit isn't released yet`)) continue;
    if (!need(r, l.file, `"requires" lists lesson ${n}, but there is no lesson ${n}`)) continue;
    // A published lesson can't need a hidden one. Drafts (e.g. a draft unit's lessons) may need each other.
    need(!r.draft || l.draft, l.file, `"requires" lists lesson ${n}, which is a draft (not on the home page)`);
    // Earlier in the course: by unit position, then lesson order (a draft without a place: by number).
    if (r.seq && l.seq) need(r.seq < l.seq, l.file, `"requires" lists lesson ${n} (${r.label}), which comes after this lesson (${l.label}) in the course`);
    else need(n < l.order, l.file, `"requires" lists lesson ${n}, which isn't earlier than this lesson (${l.order})`);
  }
}

// "Catch me up" starting points: sample:<key> means that sample AI reply from the unit's tester settings.
for (const l of lessons) {
  for (const w of l.widgets.filter((x) => x.kind === "scamTester")) {
    const c = units.find((u) => u.unit === l.unit)?.tester;
    const raw = w.catchUpRaw;
    delete w.catchUpRaw;
    if (!need(c, l.file, "uses scamTester but its unit has no Scam Rule Tester settings")) continue;
    for (const st of w.steps) need(c.prompts[st] || c.sampleReplies[st], l.file, `scamTester step "${st}" has no matching prompt or sample reply`);
    const done = units.find((u) => u.unit === l.unit).done;
    for (const n of [...w.checklist, ...(raw.checklist ?? [])]) need(Number.isInteger(n) && n >= 1 && n <= done.length, l.file, `checklist item ${n} doesn't exist (the unit's Done checklist has ${done.length})`);
    const lines = (v, part) =>
      (Array.isArray(v) ? v : v === undefined ? [] : [v])
        .map((x) => {
          const m = String(x).match(/^sample:(\w+)$/);
          if (!m) return String(x).trim();
          const r = c.sampleReplies[m[1]];
          need(r && r[part], l.file, `catchUp ${part}: "${x}" has no sample ${part} for "${m[1]}"`);
          return (r?.[part] ?? "").trim();
        })
        .filter(Boolean)
        .join("\n");
    const blockAt = raw.blockAt ?? c.slider.start;
    need(Number.isInteger(blockAt) && blockAt >= c.slider.min && blockAt <= c.slider.max, l.file, `catchUp "blockAt" must be a whole number from ${c.slider.min} to ${c.slider.max}`);
    need(raw.finalRuns === undefined || (Number.isInteger(raw.finalRuns) && raw.finalRuns >= 0), l.file, 'catchUp "finalRuns" must be 0 or more');
    w.catchUp = {
      rulesText: lines(raw.rules, "rules"),
      examplesText: lines(raw.examples, "examples"),
      blockAt,
      runTraining: raw.runTraining === true,
      finalRuns: raw.finalRuns ?? 0,
      learned: raw.learned === true,
      checklist: raw.checklist ?? [],
    };
  }
}
// The public About page (content/about.md).
const about = buildAbout(need);

// The Word vault (content/glossary.md).
const glossary = buildGlossary(lessons, draftUnitNumbers, need, hiddenLessons);

for (const l of lessons) delete l.file;

// Every diagram in content/diagrams/diagrams.json found its lesson (only when the real lessons are built).
if (!useFixtures) for (const d of DIAGRAMS) need(DIAGRAMS_PLACED.has(d.file) || hiddenLessons.has(d.lesson), "content/diagrams/diagrams.json", `diagram "${d.file}" wasn't placed: is lesson ${d.lesson} on the site?`);

// Card photos: every mapped photo is used and credited (only when the real lessons are built).
if (!useFixtures) checkPhotos(need);
const credits = photoCredits().filter((c) => c.cards.length);

if (problems.length) {
  console.error("\nLesson files need fixing:\n  - " + problems.join("\n  - ") + "\n");
  process.exit(1);
}

// Course order: by unit position, then lesson order (seq); drafts last, by number.
lessons.sort((a, b) => (a.seq ?? Infinity) - (b.seq ?? Infinity) || a.order - b.order);
fs.writeFileSync(outFile, JSON.stringify(lessons, null, 2));
fs.writeFileSync(unitsFile, JSON.stringify(units, null, 2));
// Lessons adults can open before the lessons they need (units with "openForAdults: true"), for the
// browser's lock checks. Small on purpose: the lock components load it on every page (lib/adult-open.ts).
fs.writeFileSync(path.join(root, "lib", "adult-open.generated.json"), JSON.stringify({ lessons: units.filter((u) => u.openForAdults).flatMap((u) => u.lessons) }, null, 2));
fs.writeFileSync(glossaryFile, JSON.stringify(glossary, null, 2));
// Test builds only (content-fixtures on): lets the app show test-only placeholders, e.g. the feedback form link.
fs.writeFileSync(path.join(root, "lib", "build-info.generated.json"), JSON.stringify({ fixtures: useFixtures }, null, 2));
fs.writeFileSync(aboutFile, JSON.stringify(about, null, 2));
fs.writeFileSync(path.join(root, "lib", "photo-credits.generated.json"), JSON.stringify(credits, null, 2));
const drafts = lessons.filter((l) => l.draft).length;
for (const [n, d] of unreleased) console.log(`Unit ${n} isn't released yet (releaseOn ${d}, Pacific time): left out of this build.`);
console.log(`Built ${lessons.length} lesson(s)${drafts ? ` (${drafts} draft)` : ""} in ${units.length} unit(s), ${glossary.length} vault word(s)${useFixtures ? " WITH TEST OVERRIDES from content-fixtures/" : ""} -> lib/lessons.generated.json, lib/units.generated.json`);
