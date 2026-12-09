// Units: content/units/unit-N.md. Gives every published lesson its unit and its "Unit.Lesson" label,
// and builds lib/units.generated.json (titles, summary pages, the Scam Rule Tester settings).
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { marked } from "marked";
import { contentFiles, root } from "./content-dirs.mjs";
import { readQuiz } from "./quiz.mjs";
import { readTester } from "./tester.mjs";
import { audienceHtml } from "./audience.mjs";
import { isReleased, pacificToday, readReleaseOn } from "./release.mjs";

const UNIT_KEYS = new Set("unit position slug badge title lessons premium draft releaseOn blurb suggestedFirst words recap scamRuleTester done openForAdults".split(" "));
const UNIT_SECTIONS = { "what you learned": "learned", "what you built": "built", "what's next": "next", "what’s next": "next" };
/** Words the summary page fills in from the learner's device. */
export const BUILT_WORDS = "lessonsDone lessonsTotal rulesRight rulesTotal rulesMissed rulesBlocked learnedRight learnedMissed learnedBlocked finalRuns".split(" ");

function readUnitFile(full, file, need) {
  const { data, content } = matter(fs.readFileSync(full, "utf8"));
  for (const k of Object.keys(data)) need(UNIT_KEYS.has(k), file, `unknown setting "${k}" at the top of the file`);
  need(Number.isInteger(data.unit) && data.unit > 0, file, 'needs "unit" (a whole number, like 3): the fixed key lessons and saved progress use');
  // position: the unit number learners see, and the course order. slug: its address (/units/<slug>).
  // Both default to the key for old files. badge: the unit badge's name (optional).
  const position = data.position ?? data.unit;
  need(Number.isInteger(position) && position > 0, file, '"position" must be a whole number, like 3 (the unit number learners see)');
  const slug = String(data.slug ?? `unit-${data.unit}`);
  need(/^[a-z][a-z0-9-]*$/.test(slug), file, '"slug" must be lowercase letters, numbers and dashes, starting with a letter, like inside-modern-ai');
  need(data.badge === undefined || (typeof data.badge === "string" && data.badge.trim()), file, '"badge" must be the badge\'s name in quotes, like "AI insider"');
  need(typeof data.title === "string" && data.title, file, 'needs a "title"');
  need(data.premium === undefined || typeof data.premium === "boolean", file, '"premium" must be true or false');
  need(data.draft === undefined || typeof data.draft === "boolean", file, '"draft" must be true or false');
  // openForAdults: true (Brief #34): adults (18+) can open this unit's lessons before the lessons they
  // need; they see "Suggested first: ..." instead of a lock. Teens and unknown age keep the lock.
  need(data.openForAdults === undefined || typeof data.openForAdults === "boolean", file, '"openForAdults" must be true or false');
  const releaseOn = readReleaseOn(data.releaseOn);
  need(releaseOn !== undefined, file, '"releaseOn" must be a date like 2026-12-08 (year-month-day, Pacific time)');
  const range = data.lessons;
  if (range !== undefined)
    need(Array.isArray(range) && range.length === 2 && range.every(Number.isInteger) && range[0] <= range[1], file, '"lessons" must be the first and last running lesson number, like [1, 8]');
  const sf = data.suggestedFirst ?? [];
  need(Array.isArray(sf) && sf.every(Number.isInteger), file, '"suggestedFirst" must be a list of unit numbers, like [3]');
  const words = (data.words ?? []).map((w, i) => {
    need(w && w.term && w.meaning, file, `word ${i + 1} needs "term" and "meaning"`);
    return { term: String(w?.term ?? ""), meaning: String(w?.meaning ?? "") };
  });
  const recap = readQuiz(data.recap, file, need, "recap question");
  if (recap.length) need(recap.length === 3, file, `"recap" needs exactly 3 questions (it has ${recap.length})`);

  // Body: "## What you learned", "## What you built", "## What's next".
  const md = { learned: "", built: "", next: "" };
  let cur = null;
  for (const line of content.split("\n")) {
    const m = line.match(/^##\s+(.+?)\s*$/);
    if (m) {
      cur = UNIT_SECTIONS[m[1].toLowerCase()] ?? null;
      need(cur, file, `"## ${m[1]}" isn't a summary section. Use: What you learned, What you built, What's next`);
      continue;
    }
    if (cur) md[cur] += line + "\n";
    else need(!line.trim(), file, `text before the first "## " heading isn't shown: "${line.trim().slice(0, 40)}"`);
  }
  for (const w of md.built.matchAll(/\{(\w+)\}/g)) need(BUILT_WORDS.includes(w[1]), file, `"{${w[1]}}" isn't a number the app knows. Use one of: ${BUILT_WORDS.map((x) => `{${x}}`).join(" ")}`);
  // Audience markers (Brief #34) work here too: <!-- audience: teen --> ... <!-- /audience -->.
  const html = (s) => audienceHtml(s, file, need, (m) => marked.parse(m));
  return {
    unit: data.unit,
    position,
    slug,
    badge: data.badge ? String(data.badge).trim() : null,
    title: String(data.title ?? ""),
    premium: data.premium === true,
    // draft: true hides the unit and its lessons from the home page and Next; addresses still work (QA).
    draft: data.draft === true,
    openForAdults: data.openForAdults === true,
    // releaseOn: the unit stays out of the build until this date (Pacific time). See release.mjs.
    releaseOn: releaseOn ?? null,
    blurb: String(data.blurb ?? ""),
    range: Array.isArray(range) ? range : null,
    suggestedFirst: sf,
    words,
    recap,
    learned: html(md.learned),
    // {word} becomes a slot the page fills in from this device.
    built: html(md.built).replace(/\{(\w+)\}/g, '<span data-built="$1">…</span>'),
    next: html(md.next),
    testerRaw: data.scamRuleTester ?? null,
    done: data.done ?? null,
  };
}

/** The project 1 file still holds the tester settings until they move into a unit file. */
function p1Tester() {
  const full = path.join(root, "content", "projects", "p1-scam-message-detector.md");
  if (!fs.existsSync(full)) return null;
  const { data } = matter(fs.readFileSync(full, "utf8"));
  return data.scamRuleTester ? { raw: data.scamRuleTester, done: data.done ?? [], file: "p1-scam-message-detector.md" } : null;
}

/** Units not released yet: number -> releaseOn (filled by buildUnits). */
export const unreleased = new Map();
/** Running ids of lessons left out because their unit isn't released yet. */
export const hiddenLessons = new Set();

/** Units hidden with "draft: true" (filled by buildUnits). */
export const draftUnitNumbers = new Set();

/**
 * Reads the unit files, gives each published lesson its unit, label and premium flag,
 * and checks units run in order. Mutates lessons. Returns the units that have lessons.
 */
export function buildUnits(lessons, need) {
  const byNumber = new Map();
  for (const { file, full, fixture } of contentFiles("units")) {
    const u = readUnitFile(full, file, need);
    // A fixture unit file (testing only) replaces the real one with the same number.
    if (byNumber.has(u.unit) && !fixture) need(false, file, `unit ${u.unit} has two files`);
    byNumber.set(u.unit, { ...u, file });
  }

  // Units not released yet (releaseOn after today, Pacific time) are left out of the build entirely:
  // their lessons get no pages, so none of their text is in the public files. A draft unit stays a draft.
  const today = pacificToday();
  unreleased.clear();
  for (const u of byNumber.values()) if (!u.draft && !isReleased(u.releaseOn, today)) unreleased.set(u.unit, u.releaseOn);
  const unitOf = (l) => (l.unitField !== undefined ? l.unitField : [...byNumber.values()].find((u) => u.range && l.order >= u.range[0] && l.order <= u.range[1])?.unit);
  for (let i = lessons.length - 1; i >= 0; i--) {
    const u = unitOf(lessons[i]);
    if (unreleased.has(u)) {
      hiddenLessons.add(lessons[i].order);
      lessons.splice(i, 1);
    }
  }
  for (const n of unreleased.keys()) byNumber.delete(n);

  const published = lessons.filter((l) => !l.draft).sort((a, b) => a.order - b.order);
  for (const l of lessons) {
    const fromRange = [...byNumber.values()].find((u) => u.range && l.order >= u.range[0] && l.order <= u.range[1]);
    if (l.unitField !== undefined) {
      need(Number.isInteger(l.unitField) && l.unitField > 0, l.file, '"unit" must be a whole number, like 3');
      if (need(byNumber.has(l.unitField), l.file, `"unit: ${l.unitField}" has no unit file (content/units/unit-${l.unitField}.md)`) && fromRange)
        need(fromRange.unit === l.unitField, l.file, `says "unit: ${l.unitField}" but unit ${fromRange.unit}'s file lists lessons ${fromRange.range.join("–")}`);
      l.unit = l.unitField;
    } else l.unit = fromRange?.unit ?? null;
    if (!l.draft) need(l.unit !== null, l.file, `isn't in any unit: add "unit: N", or put ${l.order} in a unit file's "lessons"`);
    const u = byNumber.get(l.unit);
    need(l.premiumField === undefined || typeof l.premiumField === "boolean", l.file, '"premium" must be true or false');
    l.premium = typeof l.premiumField === "boolean" ? l.premiumField : !!u?.premium;
    delete l.unitField;
    delete l.premiumField;
  }

  // Course order is by unit "position" (never by key or lesson number): each unit's lessons in "order".
  const posOf = (key) => byNumber.get(key)?.position ?? Infinity;
  const seen = new Map();
  for (const u of byNumber.values()) {
    if (u.draft) continue;
    if (seen.has(u.position)) need(false, u.file, `"position: ${u.position}" is also used by unit ${seen.get(u.position).unit}`);
    else seen.set(u.position, u);
  }
  const slugs = new Map();
  for (const u of byNumber.values()) {
    if (slugs.has(u.slug)) need(false, u.file, `"slug: ${u.slug}" is also used by unit ${slugs.get(u.slug)}`);
    slugs.set(u.slug, u.unit);
  }
  published.sort((a, b) => posOf(a.unit) - posOf(b.unit) || a.order - b.order);
  const count = {};
  published.forEach((l, i) => {
    l.seq = i + 1;
    if (l.unit === null) return;
    count[l.unit] = (count[l.unit] ?? 0) + 1;
    l.label = `${byNumber.get(l.unit).position}.${count[l.unit]}`;
  });
  for (const l of lessons) l.label ??= String(l.order); // drafts

  // A draft unit: its lessons become drafts too (they keep their "4.1" labels for QA).
  for (const l of lessons) if (byNumber.get(l.unit)?.draft) l.draft = true;

  draftUnitNumbers.clear();
  for (const u of byNumber.values()) if (u.draft) draftUnitNumbers.add(u.unit);
  const units = [...byNumber.values()]
    .filter((u) => count[u.unit] && !u.draft)
    .sort((a, b) => a.position - b.position)
    .map((u) => {
      for (const n of u.suggestedFirst) need(byNumber.has(n) && posOf(n) < u.position, u.file, `"suggestedFirst" lists unit ${n}, which isn't an earlier unit`);
      const mine = published.filter((l) => l.unit === u.unit);
      // Scam Rule Tester settings: from this unit file, else project 1's file (while it exists).
      let tester = null;
      let done = [];
      const usesTester = mine.some((l) => l.widgets.some((w) => w.kind === "scamTester"));
      if (u.testerRaw) {
        tester = readTester(u.testerRaw, u.file, need);
        done = (u.done ?? []).map(String);
      } else if (usesTester) {
        const p1 = p1Tester();
        if (need(p1, u.file, 'a lesson uses "scamTester" but there\'s no "scamRuleTester:" block in this unit file')) {
          tester = readTester(p1.raw, p1.file, need);
          done = p1.done.map(String);
        }
      }
      return {
        unit: u.unit,
        position: u.position,
        slug: u.slug,
        badge: u.badge,
        title: u.title,
        releaseOn: u.releaseOn,
        premium: u.premium,
        openForAdults: u.openForAdults,
        blurb: u.blurb,
        suggestedFirst: u.suggestedFirst,
        lessons: mine.map((l) => l.order),
        words: u.words,
        recap: u.recap,
        learned: u.learned,
        built: u.built,
        next: u.next,
        tester,
        done,
      };
    });
  return units;
}
