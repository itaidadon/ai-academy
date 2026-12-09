// Lesson progress and lesson locks.
// Run: node --experimental-strip-types scripts/tests/progress.test.ts (after the lesson and project builds)
import fs from "node:fs";
import { LESSONS_DONE_KEY, P1_KEY, learnedHeadingText, projectStatus, unitIntroText, unitStage, fullChain, markDone, missingLessons, needsLabel, readDone, thenList, type RequiresMap } from "../../lib/progress.ts";
import { APP_PREFIX, AGE_KEY, clearAppData, forgetEverything, saveAge } from "../../lib/age-gate.ts";
// @ts-expect-error plain JS build helper
import { readRequires } from "../requires.mjs";

let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : `\n     got  ${JSON.stringify(got)}\n     want ${JSON.stringify(want)}`}`);
};

class FakeStorage {
  m = new Map<string, string>();
  get length() {
    return this.m.size;
  }
  key(i: number) {
    return [...this.m.keys()][i] ?? null;
  }
  getItem(k: string) {
    return this.m.has(k) ? this.m.get(k)! : null;
  }
  setItem(k: string, v: string) {
    this.m.set(k, String(v));
  }
  removeItem(k: string) {
    this.m.delete(k);
  }
}
const blocked = {
  getItem: (): string | null => {
    throw new Error("blocked");
  },
  setItem: () => {
    throw new Error("blocked");
  },
};

// --- The real map, from the built lesson and project files
type Built = { order: number; draft: boolean; requires: number[] };
const lessons: Built[] = JSON.parse(fs.readFileSync(new URL("../../lib/lessons.generated.json", import.meta.url), "utf8"));
const projects: { slug: string; requires: number[] }[] = JSON.parse(fs.readFileSync(new URL("../../lib/projects.generated.json", import.meta.url), "utf8"));
const map: RequiresMap = Object.fromEntries(lessons.map((l) => [l.order, l.requires]));
const published = lessons.filter((l) => !l.draft);
eq(
  "approved map (lessons 1-26, plus the new units' 27-33 from the Writer's drafts)",
  Object.fromEntries(published.map((l) => [l.order, l.requires])),
  { 1: [], 2: [], 3: [2], 4: [], 5: [], 6: [], 7: [6], 8: [], 9: [6], 10: [6], 11: [4], 12: [], 13: [1, 4], 14: [9, 13], 15: [14], 16: [15], 17: [16], 18: [17], 19: [18], 20: [19], 21: [9, 12], 22: [21], 23: [12, 22], 24: [4, 7, 23], 25: [12, 24], 26: [12, 25], 27: [4,  8], 28: [10], 29: [9,  10], 30: [6,  7], 31: [8,  9,  12], 32: [11], 33: [8, 27] }
);
const p1 = projects.find((p) => p.slug.startsWith("p1-"))!;
eq("approved map: project 1 -> [1, 4, 9]", p1.requires, [1, 4, 9]);
// Earlier means earlier in the course (units by position), not a smaller number: 3.1 (lesson 27) comes before 5.1 (13).
const seqOf = (n: number) => (published.find((x) => x.order === n) as unknown as { seq: number } | undefined)?.seq ?? Infinity;
eq("every requires points at an earlier (course order), published lesson", published.every((l) => l.requires.every((n) => seqOf(n) < seqOf(l.order))), true);

// --- Completion: saved on the device under one ai-academy: key
{
  const s = new FakeStorage();
  eq("key starts with ai-academy:", LESSONS_DONE_KEY.startsWith(APP_PREFIX), true);
  eq("fresh device: nothing done", readDone(s), []);
  markDone(s, 2);
  eq("finish lesson 2: saved", readDone(s), [2]);
  markDone(s, 2);
  eq("finishing again: no duplicate", JSON.parse(s.getItem(LESSONS_DONE_KEY)!), [2]);
  markDone(s, 1);
  eq("kept in order", readDone(s), [1, 2]);
  eq("only one key used", [...s.m.keys()], [LESSONS_DONE_KEY]);
  s.setItem(LESSONS_DONE_KEY, "not json");
  eq("bad data counts as nothing done", readDone(s), []);
  s.setItem(LESSONS_DONE_KEY, JSON.stringify([3, "x", -1, 2.5, 3]));
  eq("odd entries ignored", readDone(s), [3]);
  eq("blocked storage: no error, nothing done", [readDone(blocked), markDone(blocked, 4)], [[], [4]]);
  eq("no storage: no error", readDone(null), []);
}

// --- Locks
{
  eq("lesson 3 chain", fullChain(map[3], map), [2]);
  eq("lesson 3 locked on a fresh device", missingLessons(fullChain(map[3], map), []), [2]);
  eq("lesson 3 opens after lesson 2", missingLessons(fullChain(map[3], map), [2]), []);
  eq("lessons with no needs are never locked", published.filter((l) => l.requires.length === 0).every((l) => missingLessons(fullChain(l.requires, map), []).length === 0), true);
  const chain = fullChain(p1.requires, map);
  eq("project 1 full chain includes indirect lesson 6", chain, [1, 4, 6, 9]);
  eq("project 1, fresh device: everything, in order", missingLessons(chain, []), [1, 4, 6, 9]);
  eq("project 1 without lessons 6 and 9", missingLessons(chain, [1, 4]), [6, 9]);
  const labelOf = (n: number) => (lessons as (Built & { label: string })[]).find((l) => l.order === n)!.label;
  eq("labels: 6 -> 1.6, 9 -> 2.1, 12 -> 2.4", [6, 9, 12].map(labelOf), ["1.6", "2.1", "2.4"]);
  eq("project 1 message", `Finish ${thenList(missingLessons(chain, [1, 4]).map(labelOf))} first`, "Finish lesson 1.6, then lesson 2.1 first");
  eq("project 1 opens with all four", missingLessons(chain, [1, 4, 6, 9]), []);
  eq("deeper chains work too", fullChain([5], { 5: [4], 4: [2, 3], 3: [1], 2: [1] }), [1, 2, 3, 4, 5]);
  eq("loops can't hang", fullChain([2], { 1: [2], 2: [1] }), [1, 2]);
  eq("home label: one", needsLabel(["1.2"]), "Needs lesson 1.2");
  eq("home label: two", needsLabel(["1.6", "2.1"]), "Needs lessons 1.6 and 2.1");
  eq("home label: many", needsLabel(["1.1", "1.4", "1.6", "2.1"]), "Needs lessons 1.1, 1.4, 1.6 and 2.1");
}

// --- Clear and under 13 remove finished lessons too (and so re-lock)
{
  const s = new FakeStorage();
  saveAge(s, "13-17");
  markDone(s, 2);
  s.setItem("other-site:thing", "x");
  clearAppData(s);
  eq("clear: finished lessons gone", s.getItem(LESSONS_DONE_KEY), null);
  eq("clear: lesson 3 locked again", missingLessons(fullChain(map[3], map), readDone(s)), [2]);
  eq("clear: age gone, other sites' data kept", [s.getItem(AGE_KEY), s.getItem("other-site:thing")], [null, "x"]);
}
{
  const local = new FakeStorage();
  const session = new FakeStorage();
  saveAge(local, "25+");
  markDone(local, 6);
  forgetEverything(local, session);
  eq("under 13: finished lessons gone", [local.getItem(LESSONS_DONE_KEY), readDone(local)], [null, []]);
}

// --- Home page: project 1 status from its saved work
{
  eq("p1 key is an ai-academy: key (so Clear removes it)", P1_KEY.startsWith(APP_PREFIX), true);
  eq("p1: nothing saved", projectStatus(null, 3), "not started");
  eq("p1: bad data", projectStatus("{oops", 3), "not started");
  eq("p1: only switched tabs", projectStatus(JSON.stringify({ tab: "rules", rulesText: "", checklist: [false, false, false] }), 3), "not started");
  eq("p1: wrote some rules", projectStatus(JSON.stringify({ rulesText: "prize = 3" }), 3), "in progress");
  eq("p1: ran the final test", projectStatus(JSON.stringify({ finalRuns: 1 }), 3), "in progress");
  eq("p1: some boxes ticked", projectStatus(JSON.stringify({ checklist: [true, false, true] }), 3), "in progress");
  eq("p1: every box ticked", projectStatus(JSON.stringify({ checklist: [true, true, true] }), 3), "done");
}

// --- Build check for "requires"
{
  const run = (v: unknown) => {
    const problems: string[] = [];
    const out = readRequires(v, "x.md", (c: unknown, _f: string, m: string) => (c ? true : (problems.push(m), false)));
    return { out, problems: problems.length };
  };
  eq("requires: missing = none", run(undefined), { out: [], problems: 0 });
  eq("requires: [] ok", run([]), { out: [], problems: 0 });
  eq("requires: sorted", run([9, 1, 4]), { out: [1, 4, 9], problems: 0 });
  eq("requires: not a list -> problem", run(3).problems, 1);
  eq("requires: words -> problem", run(["two"]).problems, 1);
  eq("requires: repeat -> problem", run([2, 2]).problems, 1);
}

// Unit summary wording (audit Dec 8): "end of unit" only once all its lessons are done
{
  const u = [1, 2, 3, 4];
  eq("unit stage: progress not read yet -> todo", unitStage(u, null), "todo");
  eq("unit stage: 0 done -> todo", unitStage(u, []), "todo");
  eq("unit stage: 2 of 4 done -> todo", unitStage(u, [1, 3]), "todo");
  eq("unit stage: other units' lessons don't count", unitStage(u, [5, 6, 7, 8]), "todo");
  eq("unit stage: all 4 done -> done", unitStage(u, [1, 2, 3, 4, 9]), "done");
  eq("unit stage: empty unit never 'done'", unitStage([], [1]), "todo");
  eq("todo wording", [unitIntroText(4, "todo"), learnedHeadingText("todo")], ["Here's what's in unit 4.", "What you'll learn in this unit"]);
  eq("done wording (as before)", [unitIntroText(4, "done"), learnedHeadingText("done")], ["You've reached the end of unit 4.", "What you learned"]);
}

console.log(fails ? `\n${fails} failed` : "\nAll passed");
process.exit(fails ? 1 : 0);
