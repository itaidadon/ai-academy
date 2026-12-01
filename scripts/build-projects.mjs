// Turns every markdown file in content/projects into lib/projects.generated.json.
// Runs with build-lessons.mjs before dev, build and lint. Problems stop the build
// with a plain-English message.
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { marked } from "marked";
import { lessonNumbers, readRequires } from "./requires.mjs";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const dir = path.join(root, "content", "projects");
const outFile = path.join(root, "lib", "projects.generated.json");

const problems = [];
const need = (cond, file, msg) => { if (!cond) problems.push(`${file}: ${msg}`); return cond; };
const str = (v) => (v == null ? "" : String(v));

const TOP = new Set("title minutes minutesLabel premium order summary requires done steps scamRuleTester draft".split(" "));
const STEP = new Set("id title minutes action expect sample checklist".split(" "));
const TESTER = new Set("rules examples learner slider finalTest tryMessages prompts messages sampleReplies".split(" "));
// Sections only for the team, never shown to learners.
const HIDDEN = new Set(["test log"]);

function sections(body) {
  const out = [];
  let cur = { title: "", md: "" };
  for (const line of body.split("\n")) {
    const m = line.match(/^##\s+(.+?)\s*$/);
    if (m) { out.push(cur); cur = { title: m[1], md: "" }; continue; }
    cur.md += line + "\n";
  }
  out.push(cur);
  return out.filter((s) => s.title || s.md.trim());
}

function tester(t, file) {
  for (const k of Object.keys(t)) need(TESTER.has(k), file, `unknown setting "${k}" in scamRuleTester`);
  const r = t.rules ?? {};
  const sl = t.slider ?? {};
  const msgs = (t.messages ?? []).map((m, i) => {
    need(["train", "test"].includes(m.set), file, `message ${i + 1} needs "set: train" or "set: test"`);
    need(["scam", "ok"].includes(m.label), file, `message ${i + 1} needs "label: scam" or "label: ok"`);
    need(m.text, file, `message ${i + 1} needs "text"`);
    return { id: str(m.id ?? `m${i + 1}`), set: m.set, label: m.label, text: str(m.text) };
  });
  need(msgs.some((m) => m.set === "train") && msgs.some((m) => m.set === "test"), file, "scamRuleTester needs both train and test messages");
  const replies = {};
  for (const [k, v] of Object.entries(t.sampleReplies ?? {}))
    replies[k] = { note: str(v.note), rules: str(v.rules), examples: str(v.examples) };
  return {
    rules: {
      defaultBlockAt: Number(r.defaultBlockAt ?? 3),
      minPoints: Number(r.minPoints ?? -5),
      maxPoints: Number(r.maxPoints ?? 5),
      maxRules: Number(r.maxRules ?? 300),
      skippedLine: str(r.skippedLine || "Line {n} skipped: couldn't find '= points'."),
      outOfRange: str(r.outOfRange || "Line {n} skipped: points must be a whole number from -5 to 5."),
    },
    examples: {
      maxLines: Number(t.examples?.maxLines ?? 50),
      maxChars: Number(t.examples?.maxChars ?? 200),
      refuseMessage: str(t.examples?.refuseMessage || "Use made-up messages only."),
    },
    learner: { blockAtPercent: Number(t.learner?.blockAtPercent ?? 50), topClues: Number(t.learner?.topClues ?? 10) },
    slider: { min: Number(sl.min ?? 1), max: Number(sl.max ?? 10), start: Number(sl.start ?? r.defaultBlockAt ?? 3) },
    finalTest: { warning: str(t.finalTest?.warning), runCounterNote: str(t.finalTest?.runCounterNote) },
    tryMessages: (t.tryMessages ?? []).map(str),
    prompts: Object.fromEntries(Object.entries(t.prompts ?? {}).map(([k, v]) => [k, str(v).trim()])),
    sampleReplies: replies,
    messages: msgs,
  };
}

const lessonsByNumber = lessonNumbers(path.join(root, "content", "lessons"));
const projects = [];
const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(".md")).sort() : [];
for (const file of files) {
  const { data, content } = matter(fs.readFileSync(path.join(dir, file), "utf8"));
  for (const k of Object.keys(data)) need(TOP.has(k), file, `unknown setting "${k}" at the top of the file`);
  need(data.title, file, 'needs a "title"');
  need(Number.isFinite(data.minutes), file, 'needs "minutes" (a number)');
  need(Number.isFinite(data.order), file, 'needs "order" (a number)');
  // requires: [lesson numbers] to finish before the project opens. Must be published lessons.
  const requires = readRequires(data.requires, file, need);
  for (const n of requires) {
    const l = lessonsByNumber.get(n);
    if (need(l, file, `"requires" lists lesson ${n}, but there is no lesson ${n}`)) need(!l.draft, file, `"requires" lists lesson ${n}, which is a draft (not on the home page)`);
  }
  const steps = (data.steps ?? []).map((s, i) => {
    for (const k of Object.keys(s)) need(STEP.has(k), file, `step ${i + 1}: unknown setting "${k}"`);
    need(s.id && s.title, file, `step ${i + 1} needs "id" and "title"`);
    return { id: str(s.id), title: str(s.title), minutes: Number(s.minutes ?? 0), sample: str(s.sample), checklist: (s.checklist ?? []).map(Number) };
  });
  const t = data.scamRuleTester ? tester(data.scamRuleTester, file) : null;
  steps.forEach((s, i) => {
    if (s.sample && t) need(t.prompts[s.sample] && t.sampleReplies[s.sample], file, `step ${i + 1} has sample "${s.sample}" but no matching prompt and sample reply`);
  });

  const secs = sections(content).filter((s) => !HIDDEN.has(s.title.toLowerCase()));
  const stepSecs = [];
  const before = [];
  const after = [];
  for (const s of secs) {
    const m = s.title.match(/^Step\s+(\d+)\b/i);
    if (m) {
      const n = Number(m[1]);
      need(steps[n - 1], file, `"## ${s.title}" has no matching entry under "steps"`);
      stepSecs.push({ n, title: s.title, html: marked.parse(s.md.trim()), ...(steps[n - 1] ?? {}) });
    } else if (/^done checklist$/i.test(s.title)) {
      continue; // shown as the interactive checklist from "done"
    } else (stepSecs.length ? after : before).push({ title: s.title, html: marked.parse(s.md.trim()) });
  }
  need(stepSecs.length === steps.length, file, `has ${steps.length} steps in "steps" but ${stepSecs.length} "## Step N" sections`);

  projects.push({
    slug: file.replace(/\.md$/, ""),
    title: str(data.title),
    minutes: data.minutes,
    minutesLabel: str(data.minutesLabel || data.minutes),
    premium: data.premium === true,
    draft: data.draft === true,
    order: data.order,
    summary: str(data.summary),
    requires,
    done: (data.done ?? []).map(str),
    before,
    steps: stepSecs,
    after,
    tester: t,
  });
}

if (problems.length) {
  console.error("\nProject files need fixing:\n  - " + problems.join("\n  - ") + "\n");
  process.exit(1);
}
projects.sort((a, b) => a.order - b.order);
fs.writeFileSync(outFile, JSON.stringify(projects, null, 2));
console.log(`Built ${projects.length} project(s) -> lib/projects.generated.json`);
