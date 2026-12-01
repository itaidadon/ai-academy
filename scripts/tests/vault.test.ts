// Continue button and the Word vault (glossary.md).
// Run: node --experimental-strip-types scripts/tests/vault.test.ts
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { fullChain, nextUp, type CourseLesson, type RequiresMap } from "../../lib/progress.ts";

let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : `\n     got  ${JSON.stringify(got)}\n     want ${JSON.stringify(want)}`}`);
};
const root = new URL("../../", import.meta.url).pathname;
const build = (fixtures: boolean) => {
  try {
    execFileSync("node", ["scripts/build-lessons.mjs"], { cwd: root, env: { ...process.env, AI_ACADEMY_FIXTURES: fixtures ? "1" : "" }, stdio: "pipe" });
    return "";
  } catch (e) {
    return String((e as { stderr?: Buffer }).stderr ?? e);
  }
};
const read = (f: string) => JSON.parse(fs.readFileSync(`${root}lib/${f}`, "utf8"));
type L = { order: number; unit: number | null; label: string; draft: boolean; slug: string; title: string; requires: number[] };
type U = { unit: number; lessons: number[] };
type W = { id: string; term: string; lesson: number; label: string; unit: number; short: string; example: string };

eq("normal build works", build(false), "");
const lessons: L[] = read("lessons.generated.json");
const units: U[] = read("units.generated.json");
const map: RequiresMap = Object.fromEntries(lessons.map((l) => [l.order, l.requires]));
const course: CourseLesson[] = units.flatMap((u) =>
  u.lessons.map((n) => {
    const l = lessons.find((x) => x.order === n)!;
    return { n, label: l.label, title: l.title, slug: l.slug, chain: fullChain(l.requires, map) };
  })
);
const labelOf = (c: CourseLesson | null) => c?.label ?? null;

// --- Continue
eq("continue: fresh device -> Start 1.1", labelOf(nextUp(course, [])), "1.1");
eq("continue: after 1.1 -> 1.2", labelOf(nextUp(course, [1])), "1.2");
eq("continue: skips done lessons, picks the first not done", labelOf(nextUp(course, [1, 2, 3, 5])), "1.4");
eq("continue: never points at a locked lesson (1.3 needs 1.2)", labelOf(nextUp(course, [1, 4, 5, 6, 7, 8])), "1.2");
eq("continue: everything done -> nothing", nextUp(course, course.map((c) => c.n)), null);
eq("continue: units 1-2 done -> 3.1", labelOf(nextUp(course, Array.from({ length: 12 }, (_, i) => i + 1))), "3.1");
eq("continue: only visible units (no draft lessons in the course)", course.every((c) => !lessons.find((l) => l.order === c.n)!.draft), true);

// --- Vault words
{
  const words: W[] = read("glossary.generated.json");
  const real = (fs.readFileSync(`${root}content/glossary.md`, "utf8").match(/^\s+- term:/gm) ?? []).length;
  const u4Draft = /^draft: true$/m.test(fs.readFileSync(`${root}content/units/unit-4.md`, "utf8"));
  eq("vault: every word from glossary.md (minus hidden units)", words.length === real || (u4Draft && words.length < real), true);
  eq("vault: every word's lesson exists and is published", words.every((w) => lessons.some((l) => l.order === w.lesson && !l.draft)), true);
  eq("vault: labels match the lessons", words.every((w) => lessons.find((l) => l.order === w.lesson)!.label === w.label), true);
  eq("vault: ordered by lesson", words.map((w) => w.lesson), [...words.map((w) => w.lesson)].sort((a, b) => a - b));
  eq("vault: unique addresses", new Set(words.map((w) => w.id)).size, words.length);
  eq("vault: 'Machine learning' is lesson 1.1", words.find((w) => w.term === "Machine learning")?.label, "1.1");
}

// --- Test overrides: a hidden unit 4, and a bad glossary
const fx = `${root}content-fixtures`;
const withFx = (files: Record<string, string>) => {
  for (const [p, body] of Object.entries(files)) {
    fs.mkdirSync(`${fx}/${p}`.replace(/\/[^/]+$/, ""), { recursive: true });
    fs.writeFileSync(`${fx}/${p}`, body);
  }
  const err = build(true);
  const out = err ? null : { words: read("glossary.generated.json") as W[] };
  fs.rmSync(fx, { recursive: true, force: true });
  return { err, out };
};
{
  const u4 = fs.readFileSync(`${root}content/units/unit-4.md`, "utf8").replace(/^draft:.*\n/m, "").replace(/^unit: 4\n/m, "unit: 4\ndraft: true\n");
  const r = withFx({ "units/unit-4.md": u4 });
  eq("hidden unit 4: build works", r.err, "");
  eq("hidden unit 4: its words leave the vault", r.out?.words.some((w) => w.unit === 4), false);
  eq("hidden unit 4: other words stay", (r.out?.words.length ?? 0) > 0, true);
}
{
  const bad = '---\nterms:\n  - term: "Model"\n    lesson: 1\n    short: "x"\n    colour: red\n  - term: "Ghost"\n    lesson: 99\n    short: "y"\n  - term: "Model"\n    lesson: 2\n    short: "z"\n  - term: "Demo"\n    lesson: 90\n    short: "w"\n  - term: "No meaning"\n    lesson: 3\nextra: 1\n---\n';
  const r = withFx({ "glossary.md": bad });
  eq("bad glossary: unknown field fails", r.err.includes('unknown setting "colour"'), true);
  eq("bad glossary: unknown top setting fails", r.err.includes('unknown setting "extra" at the top'), true);
  eq("bad glossary: lesson id must exist", r.err.includes('"lesson: 99" doesn\'t exist'), true);
  eq("bad glossary: a draft lesson fails", r.err.includes('"lesson: 90" is a draft lesson'), true);
  eq("bad glossary: same word twice fails", r.err.includes('"Model" is listed twice'), true);
  eq("bad glossary: missing short fails", r.err.includes('needs "short"'), true);
}
eq("normal build again", build(false), "");
console.log(fails ? `\n${fails} failed` : "\nAll vault tests passed");
process.exit(fails ? 1 : 0);
