// XP milestones (Brief #28): thresholds, title gating, kept-for-good storage, the "Next" line (F1),
// title storage and lesson-done source (F2), toasts, what the learner wears.
// Run: node --experimental-strip-types scripts/tests/milestones.test.ts
import { readFileSync } from "node:fs";
import { award, backfill, idsFor, pointsFor, totalPoints, type RewardEvent, type Rewards } from "../../lib/rewards.ts";
import {
  MILESTONES, WEAR_KEY, dueUnlocks, extraUnlocked, grantUnlocks, isWorn, nextLine, nextMilestone, readWear, shownWear,
  titleHint, titleState, titleUnlocked, toggleExtra, unlockSheetLine, unlockSummary, unlockToast, unlocksIn, type Milestone,
} from "../../lib/milestones.ts";
import { APP_PREFIX, clearAppData, forgetEverything } from "../../lib/age-gate.ts";

let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : `\n     got  ${JSON.stringify(got)}\n     want ${JSON.stringify(want)}`}`);
};
const D = "2026-12-07";
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

// The real units, in course order (by position), from the built data.
const U = (JSON.parse(readFileSync(new URL("../../lib/units.generated.json", import.meta.url), "utf8")) as { unit: number; position: number; lessons: number[]; badge: string | null }[])
  .sort((a, b) => a.position - b.position);
const units = U.map((u) => ({ unit: u.unit, lessons: u.lessons, badge: u.badge, position: u.position }));
const courseOrder = units.flatMap((u) => u.lessons);

/** Plays lessons (and optional Go deepers) like the engine does: award, then grant unlocks. */
function play(order: number[], opts: { deeper?: boolean } = {}) {
  let r: Rewards = { earned: {} };
  const done: number[] = [];
  const log: { lesson: number; xp: number; newly: string[] }[] = [];
  const step = (e: RewardEvent) => {
    const a = award(r, idsFor(e, units, r), D);
    const g = grantUnlocks(a.rewards, done, D);
    r = g.rewards;
    return [...a.newly, ...g.newly];
  };
  for (const n of order) {
    const pre = opts.deeper ? step({ kind: "deeper", lesson: n }) : [];
    // The scam unit's tester firsts (premium), during lessons 5.2, 5.5 and 5.6 (running ids 14, 17, 18).
    const first: RewardEvent | null = n === 14 ? { kind: "train", right: 30, total: 40, missed: 6, scams: 14 } : n === 17 ? { kind: "final" } : n === 18 ? { kind: "learn" } : null;
    if (first) pre.push(...step(first));
    done.push(n);
    const newly = [...pre, ...step({ kind: "lesson", lesson: n, done: [...done] })];
    log.push({ lesson: n, xp: totalPoints(r), newly });
  }
  return { r, done, log };
}
const label = (n: number) => {
  const u = U.find((x) => x.lessons.includes(n))!;
  return `${u.position}.${u.lessons.indexOf(n) + 1}`;
};

// --- The data
eq("five milestones: 50/150/200/300/500", MILESTONES.map((m) => m.xp), [50, 150, 200, 300, 500]);
eq("extras in order", MILESTONES.map((m) => m.extra), ["Sky ring", "Dot grid", "Check pin", "Spark", "Gold ring"]);
eq("titles in order", MILESTONES.map((m) => m.title), ["Data sorter", "Model tester", "Prompt writer", "App planner", "Bug fixer"]);
eq("title lessons: 4, 9, 12; none for Data sorter and Bug fixer", MILESTONES.map((m) => m.needs?.lesson ?? null), [null, 4, 9, 12, null]);
eq("lesson labels match the built units (1.4, 2.1, 2.4)", MILESTONES.filter((m) => m.needs).map((m) => [m.needs!.label, label(m.needs!.lesson)]), [["1.4", "1.4"], ["2.1", "2.1"], ["2.4", "2.4"]]);
eq("milestone and title ids are worth 0 XP", [pointsFor("milestone:sky"), pointsFor("title:data-sorter")], [0, 0]);
eq("'App builder' isn't a title (it's a badge)", MILESTONES.some((m) => m.title === "App builder"), false);

// --- Thresholds
const at = (xp: number): Rewards => {
  // xp from Go deepers (2 each) plus one lesson for odd tens: enough to test thresholds exactly.
  const earned: Record<string, string> = {};
  let left = xp;
  for (let i = 1; left >= 10; i++, left -= 10) earned[`lesson:${100 + i}`] = D;
  for (let i = 1; left >= 2; i++, left -= 2) earned[`deeper:${200 + i}`] = D;
  return { earned };
};
eq("49 XP: nothing unlocked", grantUnlocks(at(48), [], D).newly, []);
eq("50 XP: Sky ring and Data sorter", grantUnlocks(at(50), [], D).newly, ["milestone:sky", "title:data-sorter"]);
eq("150 XP without 1.4: Dot grid, not Model tester", grantUnlocks(at(150), [], D).newly, ["milestone:sky", "title:data-sorter", "milestone:dots"]);
eq("150 XP with 1.4 done: Model tester too", grantUnlocks(at(150), [4], D).newly.includes("title:model-tester"), true);
eq("500 XP, nothing needed: all 5 extras, Data sorter and Bug fixer", grantUnlocks(at(500), [], D).newly, ["milestone:sky", "title:data-sorter", "milestone:dots", "milestone:pin", "milestone:spark", "milestone:gold", "title:bug-fixer"]);
eq("granting adds no XP", totalPoints(grantUnlocks(at(500), [4, 9, 12], D).rewards), 500);
eq("granting twice: nothing new", grantUnlocks(grantUnlocks(at(200), [4, 9], D).rewards, [4, 9], D).newly, []);

// --- In course order (onboarding branch: free units, then premium), no Go deepers
const ordered = play(courseOrder);
const firstAt = (log: typeof ordered.log, id: string) => log.find((x) => x.newly.includes(id));
eq("in order: Sky ring + Data sorter at lesson 1.5 (50 XP)", [label(firstAt(ordered.log, "milestone:sky")!.lesson), firstAt(ordered.log, "milestone:sky")!.xp, firstAt(ordered.log, "title:data-sorter")!.lesson], ["1.5", 50, 5]);
eq("in order: Dot grid + Model tester at lesson 2.4 (170 XP)", [label(firstAt(ordered.log, "milestone:dots")!.lesson), firstAt(ordered.log, "milestone:dots")!.xp, label(firstAt(ordered.log, "title:model-tester")!.lesson)], ["2.4", 170, "2.4"]);
eq("in order: Check pin + Prompt writer by unit 3 (free)", [label(firstAt(ordered.log, "milestone:pin")!.lesson).startsWith("3."), firstAt(ordered.log, "title:prompt-writer")?.lesson === firstAt(ordered.log, "milestone:pin")?.lesson], [true, true]);
eq("in order: everything, no Go deepers = 495 XP, Gold ring not reached", [totalPoints(ordered.r), extraUnlocked(ordered.r, "gold")], [495, false]);
const deep = play(courseOrder, { deeper: true });
eq("in order with every Go deeper: 561 XP, all 5 extras and titles", [totalPoints(deep.r), MILESTONES.every((m) => extraUnlocked(deep.r, m.key) && titleUnlocked(deep.r, m.titleKey))], [561, true]);
eq("all done line", nextLine(deep.r, deep.done), "You’ve unlocked all 5 extras and titles. They’re yours to keep.");

// --- Skipped 1.4, 2.1 and 2.4 (lessons can be taken out of order)
const skipped = courseOrder.filter((n) => ![4, 9, 12].includes(n));
const sk = play(skipped, { deeper: true });
eq("skipped: XP past 300", totalPoints(sk.r) >= 300, true);
eq("skipped: extras unlock on XP alone", ["sky", "dots", "pin", "spark"].map((k) => extraUnlocked(sk.r, k as Milestone["key"])), [true, true, true, true]);
eq("skipped: Model tester, Prompt writer, App planner stay locked", ["model-tester", "prompt-writer", "app-planner"].map((k) => titleUnlocked(sk.r, k as Milestone["titleKey"])), [false, false, false]);
eq("skipped: picker says 'Finish lesson 1.4' (XP reached, lesson missing)", titleHint(MILESTONES[1], titleState(MILESTONES[1], sk.r, sk.done)), "Finish lesson 1.4");
const fresh: Rewards = { earned: {} };
eq("fresh: 'Reach 150 XP and finish lesson 1.4'", titleHint(MILESTONES[1], titleState(MILESTONES[1], fresh, [])), "Reach 150 XP and finish lesson 1.4");
eq("fresh, 1.4 done: 'Reach 150 XP'", titleHint(MILESTONES[1], titleState(MILESTONES[1], fresh, [4])), "Reach 150 XP");
eq("fresh: Data sorter 'Reach 50 XP'", titleHint(MILESTONES[0], titleState(MILESTONES[0], fresh, [])), "Reach 50 XP");
// Finishing 1.4 later gives only the title, and the toast and sheet name only the title.
const later = grantUnlocks(sk.r, [...sk.done, 4], D);
eq("finish 1.4 later: only the title is new", later.newly, ["title:model-tester"]);
eq("title-only toast", unlocksIn(later.newly).map(unlockToast), ["Unlocked: the title “Model tester”"]);
eq("title-only sheet line", unlocksIn(later.newly).map(unlockSheetLine), ["Unlocked: the title “Model tester”"]);

// --- F1: the Next line never promises a title that waits on a lesson
const at150skip = grantUnlocks(at(150), [], D).rewards;
eq("F1: next title waits on 2.1", nextLine(at150skip, []), "Next at 200 XP: Check pin. The title “Prompt writer” comes after lesson 2.1.");
eq("next title will come with the XP", nextLine(grantUnlocks(at(150), [4, 9], D).rewards, [4, 9]), "Next at 200 XP: Check pin and the title “Prompt writer”.");
eq("0 XP line", nextLine({ earned: {} }, []), "Finish a lesson to start. Your first extra comes at 50 XP.");
eq("F1: all extras but a title waiting: not 'all done'", nextLine(grantUnlocks(at(500), [4, 12], D).rewards, [4, 12]), "You’ve unlocked all 5 extras. The title “Prompt writer” comes after lesson 2.1.");
eq("next milestone at 194 XP is 200", nextMilestone(grantUnlocks(at(194), [], D).rewards)?.xp, 200);

// --- Kept for good (H1, N1, F2)
const before = grantUnlocks(at(60), [], D).rewards;
const LOWER: Milestone[] = MILESTONES.map((m) => (m.key === "sky" ? { ...m, xp: 20 } : m));
const HIGHER: Milestone[] = MILESTONES.map((m) => (m.key === "sky" ? { ...m, xp: 100 } : m));
eq("threshold raised later (50 -> 100): Sky ring and Data sorter stay", [extraUnlocked(grantUnlocks(before, [], D, HIGHER).rewards, "sky"), titleUnlocked(grantUnlocks(before, [], D, HIGHER).rewards, "data-sorter")], [true, true]);
eq("threshold lowered (50 -> 20): given on the next grant at 30 XP", grantUnlocks(at(30), [], D, LOWER).newly, ["milestone:sky", "title:data-sorter"]);
eq("N1: rewards with XP but no milestone ids (first load after launch)", dueUnlocks(at(170), [4]), ["milestone:sky", "title:data-sorter", "milestone:dots", "title:model-tester"]);
const bf = backfill(range(1, 12), units, D);
eq("backfilled lessons 1.1-2.4 (170 XP) then grant: 50 and 150 with both titles", grantUnlocks(bf, range(1, 12), D).newly, ["milestone:sky", "title:data-sorter", "milestone:dots", "title:model-tester"]);
const bfNoPts = backfill(range(1, 12), units, D, false);
eq("F2b: BACKFILL_POINTS off (no lesson:N ids): title still reads lesson-done from progress", [...dueUnlocks(at(150), range(1, 12))].includes("title:model-tester") && !Object.keys(bfNoPts.earned).some((k) => k.startsWith("lesson:")), true);
const titled = grantUnlocks(at(150), [4], D).rewards;
eq("F2a: a stored title stays even if its lesson no longer reads as done", titleState(MILESTONES[1], titled, []), "unlocked");
eq("F2a: the title is stored as title:model-tester (0 XP)", ["title:model-tester" in titled.earned, totalPoints(titled)], [true, 150]);

// --- Toasts: calm, one line, no countdown or loss words
const all = MILESTONES.map((m) => ({ m, extra: true, title: true }));
const lines = [...all.map(unlockToast), ...all.map((u) => unlockToast({ ...u, title: false })), ...all.map((u) => unlockToast({ ...u, extra: false }))];
eq("toast: 'Unlocked: Sky ring · Data sorter'", unlockToast(all[0]), "Unlocked: Sky ring · Data sorter");
eq("toast: longest is 35 characters", Math.max(...lines.map((l) => l.length)), 35);
eq("sheet: 'Unlocked: Dot grid and the title “Model tester”'", unlockSheetLine(all[1]), "Unlocked: Dot grid and the title “Model tester”");
const copy = [...lines, ...all.map(unlockSheetLine), ...MILESTONES.flatMap((m) => [m.means, titleHint(m, "needs-both"), titleHint(m, "needs-xp"), titleHint(m, "needs-lesson")]),
  nextLine({ earned: {} }, []), nextLine(at150skip, []), nextLine(deep.r, deep.done), nextLine(grantUnlocks(at(500), [], D).rewards, []), ...[0, 49, 86, 149, 199, 299, 499].map((x) => nextLine(grantUnlocks(at(x), [4, 9, 12], D).rewards, [4, 9, 12]))];
const BAD_RE = /\bto go\b|\bleft\b|\blose\b|\bonly \d|\d+ more\b|premium|upgrade|subscribe|\bpay\b|\/ ?\d/i;
const bad = copy.filter((l) => BAD_RE.test(l));
eq("no countdown, loss or premium words in any milestone copy", bad, []);

// --- QA L3: several unlocks on one page load merge into one calm line
eq("summary: one unlock keeps its own line", unlockSummary(["milestone:sky", "title:data-sorter"]), null);
eq("summary: 2 milestones with titles", unlockSummary(["milestone:sky", "title:data-sorter", "milestone:dots", "title:model-tester"]), "New on Me: 2 extras, 2 titles.");
eq("summary: 4 extras, 1 title (skipped lessons)", unlockSummary(["milestone:sky", "title:data-sorter", "milestone:dots", "milestone:pin", "milestone:spark"]), "New on Me: 4 extras, 1 title.");
eq("summary: titles only", unlockSummary(["title:model-tester", "title:prompt-writer"]), "New on Me: 2 titles.");
const longest = unlockSummary(MILESTONES.flatMap((m) => [`milestone:${m.key}`, `title:${m.titleKey}`]))!;
eq("summary: longest is 30 characters or fewer, no countdown/loss/premium words", [longest.length <= 30, BAD_RE.test(longest)], [true, false]);

// --- What the learner wears
eq("wear: junk is dropped", readWear('{"ring":"rainbow","dots":"yes","pin":true,"title":"boss"}'), { pin: true });
eq("wear: bad JSON is nothing", readWear("{"), {});
let w = toggleExtra({}, "sky");
w = toggleExtra(w, "gold");
eq("one ring at a time: Gold replaces Sky", [w.ring, isWorn(w, "sky"), isWorn(w, "gold")], ["gold", false, true]);
w = toggleExtra(toggleExtra(w, "dots"), "spark");
eq("Dot grid and Spark stack with the ring", [isWorn(w, "dots"), isWorn(w, "spark"), w.ring], [true, true, "gold"]);
eq("tap the worn ring again: no ring", toggleExtra(w, "gold").ring, undefined);
eq("shown: only unlocked extras and titles", shownWear({ ring: "gold", dots: true, title: "bug-fixer" }, grantUnlocks(at(150), [], D).rewards), { dots: true });
eq("wear key is under the app prefix (Clear and under-13 remove it)", WEAR_KEY.startsWith(APP_PREFIX), true);
const mem = new Map<string, string>([[WEAR_KEY, '{"ring":"sky"}'], ["ai-academy:rewards:v1", '{"earned":{"milestone:sky":"x"}}'], ["other", "kept"]]);
const store = { get length() { return mem.size; }, key: (i: number) => [...mem.keys()][i] ?? null, getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
clearAppData(store);
eq("Clear my progress: wear and rewards (milestones, titles) gone, others kept", [...mem.keys()], ["other"]);
mem.set(WEAR_KEY, '{"title":"data-sorter"}');
forgetEverything(store, null);
eq("under 13: wear gone too", mem.has(WEAR_KEY), false);

if (fails) {
  console.log(`\n${fails} milestone test(s) failed`);
  process.exit(1);
}
console.log("\nAll milestone tests passed");
