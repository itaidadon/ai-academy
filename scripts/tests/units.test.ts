// Units, Unit.Lesson labels, premium, and "Catch me up" starting points.
// Builds twice: once with the placeholder fixtures (AI_ACADEMY_FIXTURES=1), then the normal build again.
// Run: node --experimental-strip-types scripts/tests/units.test.ts
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { learn, parseExamples, parseRules, scamPercent, scoreSet, scoreWithRules, type Message } from "../../lib/scam.ts";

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
type L = { order: number; unit: number | null; label: string; premium: boolean; draft: boolean; widgets: { kind: string; catchUp?: Record<string, unknown>; panel?: string }[] };
type U = {
  draft?: boolean;
  unit: number;
  title: string;
  lessons: number[];
  premium: boolean;
  suggestedFirst: number[];
  tester: {
    rules: { defaultBlockAt: number; minPoints: number; maxPoints: number; maxRules: number; skippedLine: string; outOfRange: string };
    slider: { min: number; max: number };
    examples: { maxLines: number; maxChars: number; refuseMessage: string };
    learner: { blockAtPercent: number };
    messages: Message[];
    sampleReplies: Record<string, { rules: string }>;
  } | null;
  done: string[];
};

// --- Normal build: the real content (units 1-3; unit 4 has no lessons yet)
eq("normal build works", build(false), "");
{
  const lessons: L[] = read("lessons.generated.json");
  const units: U[] = read("units.generated.json");
  const by = (n: number) => lessons.find((l) => l.order === n)!;
  // Unit 4 shows only once its file drops "draft: true" (the Dec 5 checkpoint). No unit 5 yet.
  const u4Draft = /^draft: true$/m.test(fs.readFileSync(`${root}content/units/unit-4.md`, "utf8"));
  eq(
    `normal: units 1-${u4Draft ? 3 : 4} (unit 4 ${u4Draft ? "is a draft" : "published"}; no unit 5)`,
    units.map((u) => [u.unit, u.title]),
    [[1, "How AI learns"], [2, "Using AI tools"], [3, "Scam message detector"], ...(u4Draft ? [] : [[4, "Build with ChatGPT"]])]
  );
  eq(
    "normal: labels 1.1-1.8, 2.1-2.4, 3.1-3.8",
    lessons.filter((l) => !l.draft && l.order <= 20).map((l) => l.label),
    ["1.1", "1.2", "1.3", "1.4", "1.5", "1.6", "1.7", "1.8", "2.1", "2.2", "2.3", "2.4", "3.1", "3.2", "3.3", "3.4", "3.5", "3.6", "3.7", "3.8"]
  );
  eq("normal: running numbers 1-20 (then 21-26 if unit 4 is published)", lessons.filter((l) => !l.draft && l.order <= 20).map((l) => l.order), Array.from({ length: 20 }, (_, i) => i + 1));
  eq("normal: units 1-2 free, 3 (and 4) premium", units.map((u) => u.premium), [false, false, true, ...(u4Draft ? [] : [true])]);
  eq("normal: lessons 1-12 free, 13-20 premium", lessons.filter((l) => !l.draft && l.order <= 20).map((l) => l.premium), [...Array(12).fill(false), ...Array(8).fill(true)]);
  eq("normal: no placeholder anywhere", JSON.stringify(lessons).includes("PLACEHOLDER") || JSON.stringify(units).includes("PLACEHOLDER"), false);
  eq("unit 3 has the tester settings (60 messages) and 5 checklist items", [units[2].tester?.messages.length, units[2].done.length], [60, 5]);
  eq("unit 3 is ids 13-20", units[2].lessons, [13, 14, 15, 16, 17, 18, 19, 20]);
  eq("every unit 3 lesson has the tester", [13, 14, 15, 16, 17, 18, 19, 20].every((n) => by(n).widgets.some((w) => w.kind === "scamTester")), true);
  eq("panels", [13, 14, 15, 16, 17, 18, 19, 20].map((n) => by(n).widgets.find((w) => w.kind === "scamTester")!.panel), ["messages", "rules", "rules", "rules", "rules", "learn", "try", "rules"]);

  // "Catch me up" starting points reproduce the numbers the Writer noted for each lesson.
  const T = units[2].tester!;
  const cu = (n: number) => by(n).widgets.find((w) => w.kind === "scamTester")!.catchUp as unknown as { rulesText: string; examplesText: string; blockAt: number; runTraining: boolean; finalRuns: number; learned: boolean };
  const settings = { ...T.rules, blockAtMin: T.slider.min, blockAtMax: T.slider.max };
  const train = T.messages.filter((m) => m.set === "train") as Message[];
  const test = T.messages.filter((m) => m.set === "test") as Message[];
  const rulesOn = (n: number, set: Message[]) => {
    const c = cu(n);
    const p = parseRules(c.rulesText, settings);
    const sc = scoreSet(set, (m) => scoreWithRules(m.text, p.rules, c.blockAt).scam);
    return [sc.right, sc.total, sc.missed, sc.falseAlarms];
  };
  eq("3.1 starts empty, nothing run", [cu(13).rulesText, cu(13).runTraining, cu(13).finalRuns], ["", false, 0]);
  eq("3.2 starts with an empty Rules box, run once", [cu(14).rulesText, cu(14).runTraining], ["", true]);
  eq("3.3 starts with the sample AI reply", cu(15).rulesText, T.sampleReplies.prompt.rules.trim());
  eq("3.4 start: 36 of 40 right, 4 missed, 0 false alarms", rulesOn(16, train), [36, 40, 4, 0]);
  eq("3.5 start: 39 of 40 right, 1 missed, 0 false alarms", rulesOn(17, train), [39, 40, 1, 0]);
  eq("3.6 start: final test 18 of 20, 2 missed, 0 blocked; run once", [...rulesOn(18, test), cu(18).finalRuns], [18, 20, 2, 0, 1]);
  const c7 = cu(19);
  const model = learn([...train, ...parseExamples(c7.examplesText, T.examples).examples]);
  const ls = scoreSet(test, (m) => scamPercent(model, m.text) >= T.learner.blockAtPercent);
  eq("3.7 start: learned model 18 of 20, 0 missed, 2 blocked", [c7.learned, ls.right, ls.total, ls.missed, ls.falseAlarms], [true, 18, 20, 0, 2]);
  // 3.8 (new): starts after the fix; its text promises these numbers.
  const c8 = cu(20);
  const ex8 = parseExamples(c8.examplesText, T.examples);
  const m8 = learn([...train, ...ex8.examples]);
  const l8 = scoreSet(test, (m) => scamPercent(m8, m.text) >= T.learner.blockAtPercent);
  eq("3.8 start: 15 fix examples, none skipped, no cookies line", [ex8.examples.length, ex8.skipped.length, /cookies/i.test(c8.examplesText)], [15, 0, false]);
  eq("3.8 start: rules still 18 of 20 on the final test, final test run once", [...rulesOn(20, test), c8.finalRuns], [18, 20, 2, 0, 1]);
  eq("3.8 start: learned model 18 of 20, 1 missed, 1 false alarm", [c8.learned, l8.right, l8.total, l8.missed, l8.falseAlarms], [true, 18, 20, 1, 1]);
  const withCookies = parseExamples((T.sampleReplies as Record<string, { examples?: string }>).fix.examples ?? "", T.examples).examples;
  const mc = learn([...train, ...withCookies]);
  const lc = scoreSet(test, (m) => scamPercent(mc, m.text) >= T.learner.blockAtPercent);
  eq("3.8 text: with the cookies line left in, 17 of 20, 1 missed, 2 false alarms", [lc.right, lc.missed, lc.falseAlarms], [17, 1, 2]);
}

// --- Unit 4 hidden and visible. A test copy of unit-4.md in content-fixtures/ (read only with
// AI_ACADEMY_FIXTURES=1) flips its draft switch; the real file isn't touched.
const fxDir = `${root}content-fixtures/units`;
const realUnit4 = fs.readFileSync(`${root}content/units/unit-4.md`, "utf8");
const withUnit4 = (draft: boolean) => {
  fs.mkdirSync(fxDir, { recursive: true });
  const body = realUnit4.replace(/^draft:.*\n/m, "").replace(/^unit: 4\n/m, `unit: 4\n${draft ? "draft: true\n" : ""}`);
  fs.writeFileSync(`${fxDir}/unit-4.md`, body);
  const err = build(true);
  fs.rmSync(`${root}content-fixtures`, { recursive: true, force: true });
  return err;
};
{
  eq("unit 4 hidden: build works", withUnit4(true), "");
  const lessons: L[] = read("lessons.generated.json");
  const units: U[] = read("units.generated.json");
  eq("unit 4 hidden: units 1-3 only", units.map((u) => u.unit), [1, 2, 3]);
  eq("unit 4 hidden: its lessons are drafts but keep 4.x labels", lessons.filter((l) => l.order >= 21 && l.order <= 26).map((l) => [l.draft, l.label]), [21, 22, 23, 24, 25, 26].map((_, i) => [true, `4.${i + 1}`]));
}
{
  eq("unit 4 visible: build works", withUnit4(false), "");
  const lessons: L[] = read("lessons.generated.json");
  const units: U[] = read("units.generated.json");
  eq("unit 4 visible: units 1-4", units.map((u) => u.unit), [1, 2, 3, 4]);
  eq("unit 4 visible: 4.1-4.6 published, premium", lessons.filter((l) => l.order >= 21 && l.order <= 26).map((l) => [l.draft, l.label, l.premium]), [21, 22, 23, 24, 25, 26].map((_, i) => [false, `4.${i + 1}`, true]));
  eq("unit 4 visible: suggests unit 3 first, ids 21-26", [units[3].suggestedFirst, units[3].lessons], [[3], [21, 22, 23, 24, 25, 26]]);
}

// --- Bad unit settings stop the build (temporary file, removed after)
{
  fs.mkdirSync(fxDir, { recursive: true });
  const f = `${fxDir}/unit-9.md`;
  fs.writeFileSync(f, '---\nunit: 9\ntitle: "x"\nsuggestedFirst: [12]\nlessons: [90, 91]\nbogus: 1\n---\n## What you built\n{nope}\n');
  const err = build(true);
  fs.rmSync(`${root}content-fixtures`, { recursive: true, force: true });
  eq("bad unit file: unknown setting named", err.includes('unknown setting "bogus"'), true);
  eq("bad unit file: unknown {word} named", err.includes('"{nope}" isn\'t a number the app knows'), true);
}

// The real unit-4.md validates as it is (today it says "draft: true").
{
  const u4 = /^draft: true$/m.test(fs.readFileSync(`${root}content/units/unit-4.md`, "utf8"));
  eq(`the real unit-4.md (${u4 ? 'with "draft: true"' : "published"}) validates`, build(false), "");
}

// --- Pictures in lessons: <!-- image: name.png — alt text -->
{
  eq("pictures: normal build works", build(false), "");
  const lessons: (L & Record<string, unknown>)[] = read("lessons.generated.json");
  const html = (n: number) => ["intro", "coreIdea", "howItBreaks", "afterQuiz", "goDeeper"].map((k) => String(lessons.find((l) => l.order === n)![k] ?? "")).join("");
  const imgs = [21, 22, 23, 24].flatMap((n) => [...html(n).matchAll(/<img src="\/lessons\/images\/([^"]+)" alt="([^"]*)" width="(\d+)" height="(\d+)"/g)].map((m) => [n, m[1], m[2].length > 10, Number(m[3]) > 0]));
  eq(
    "pictures: unit 4's 8 pictures, each with alt text and a size",
    imgs,
    [
      [21, "poll-one-question.png", true, true],
      [21, "poll-fun-app-guess.png", true, true],
      [22, "poll-before.png", true, true],
      [22, "poll-after.png", true, true],
      [22, "poll-broken.png", true, true],
      [23, "poll-laptop-12-votes.png", true, true],
      [23, "poll-phone-0-votes.png", true, true],
      [24, "poll-three-bugs.png", true, true],
    ]
  );
  const dir = `${root}public/lessons/images`;
  const big = fs.readdirSync(dir).filter((f) => fs.statSync(`${dir}/${f}`).size > 150 * 1024);
  eq("pictures: every file is 150 KB or under", big, []);
  eq("pictures: no placeholder line left as a hidden comment", lessons.some((l) => /<!--\s*image/.test(JSON.stringify(l))), false);

  const lessonFx = `${root}content-fixtures/lessons`;
  fs.mkdirSync(lessonFx, { recursive: true });
  fs.writeFileSync(
    `${lessonFx}/95-bad-pictures.md`,
    '---\ntitle: "x"\nminutes: 1\norder: 95\ndraft: true\n---\n<!-- image: missing.png — not there -->\n\n<!-- image: Bad Name.png — bad name -->\n\n<!-- image poll-before.png -->\n'
  );
  const err = build(true);
  fs.rmSync(`${root}content-fixtures`, { recursive: true, force: true });
  eq("pictures: a missing file stops the build", err.includes('image "missing.png" isn\'t in public/lessons/images/'), true);
  eq("pictures: a badly written line stops the build", err.includes("looks like a picture line but isn't written right"), true);
}

// Leave the normal build in place.
eq("normal build again", build(false), "");
console.log(fails ? `\n${fails} failed` : "\nAll unit tests passed");
process.exit(fails ? 1 : 0);
