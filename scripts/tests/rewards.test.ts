// Points and badges (curriculum/points-badges.md), incl. anti-farming.
// Run: node --experimental-strip-types scripts/tests/rewards.test.ts
import { REWARDS_KEY, allBadges, award, backfill, earnedBadges, idsFor, localIsoDate, readRewards, saveRewards, showDate, toastText, totalPoints, type RewardEvent, type Rewards } from "../../lib/rewards.ts";
import { APP_PREFIX, clearAppData, forgetEverything } from "../../lib/age-gate.ts";

let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : `\n     got  ${JSON.stringify(got)}\n     want ${JSON.stringify(want)}`}`);
};
const units = [
  { unit: 1, lessons: [1, 2, 3, 4, 5, 6, 7, 8] },
  { unit: 2, lessons: [9, 10, 11, 12] },
  { unit: 3, lessons: [13, 14, 15, 16, 17, 18, 19, 20] },
  { unit: 4, lessons: [21, 22, 23, 24, 25, 26] },
];
const D = "2026-12-05";
const step = (r: Rewards, e: RewardEvent) => award(r, idsFor(e, units, r), D);
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

// --- Lessons and units
let r: Rewards = { earned: {} };
let out = step(r, { kind: "lesson", lesson: 1, done: [1] });
eq("finish a lesson: +10 and 'First step'", [totalPoints(out.rewards), out.newly], [10, ["lesson:1", "badge:first-step"]]);
r = out.rewards;
out = step(r, { kind: "lesson", lesson: 1, done: [1] });
eq("redo the same lesson: 0 more, nothing new", [totalPoints(out.rewards), out.newly], [10, []]);
out = step(r, { kind: "lesson", lesson: 8, done: [1, 2, 3, 4, 5, 6, 8] });
eq("unit not complete (7 missing): no unit points or badge", out.newly, ["lesson:8"]);
r = out.rewards;
out = step(r, { kind: "lesson", lesson: 7, done: range(1, 8) });
eq("last lesson of unit 1: +10 +25 and 'How AI learns'", [out.newly, totalPoints(out.rewards) - totalPoints(r)], [["lesson:7", "unit:1", "badge:unit-1"], 35]);
r = out.rewards;
out = step(r, { kind: "lesson", lesson: 20, done: [...range(1, 8), 20] });
eq("lesson 3.8: 'Fixed and tested'", out.newly.includes("badge:fixed-and-tested"), true);

// --- Tester presses: once each
r = { earned: {} };
out = step(r, { kind: "train", right: 26, total: 40, missed: 14, scams: 14 });
eq("empty rules run: +5, no 'First catch' (every scam missed)", [out.newly, totalPoints(out.rewards)], [["first:train"], 5]);
r = out.rewards;
out = step(r, { kind: "train", right: 36, total: 40, missed: 4, scams: 14 });
eq("better run: badges only, the +5 isn't paid twice", [out.newly, totalPoints(out.rewards)], [["badge:first-catch", "badge:sharp-filter"], 5]);
r = out.rewards;
out = step(r, { kind: "train", right: 39, total: 40, missed: 1, scams: 14 });
eq("pressing again: nothing new", out.newly, []);
out = step(r, { kind: "train", right: 35, total: 40, missed: 5, scams: 14 });
eq("35/40 isn't 'Sharp filter' (fresh device)", idsFor({ kind: "train", right: 35, total: 40, missed: 5, scams: 14 }, units, { earned: {} }).includes("badge:sharp-filter"), false);
out = step(r, { kind: "final" });
eq("final test: +5 and 'Exam day'", out.newly, ["first:final", "badge:exam-day"]);
r = out.rewards;
eq("final test again: nothing", step(r, { kind: "final" }).newly, []);
out = step(r, { kind: "learn" });
eq("Learn from examples: +5 once", [out.newly, step(out.rewards, { kind: "learn" }).newly], [["first:learn"], []]);

// --- Go deeper
r = { earned: {} };
out = step(r, { kind: "deeper", lesson: 1 });
eq("open Go deeper: +2 and 'Curious'", [out.newly, totalPoints(out.rewards)], [["deeper:1", "badge:curious"], 2]);
r = out.rewards;
eq("same lesson again: nothing", step(r, { kind: "deeper", lesson: 1 }).newly, []);
for (const n of [2, 3, 4]) r = step(r, { kind: "deeper", lesson: n }).rewards;
out = step(r, { kind: "deeper", lesson: 5 });
eq("5th lesson's Go deeper: 'Deep diver'", out.newly.includes("badge:deep-diver"), true);

// --- Nothing is ever removed, points only go up
{
  let s: Rewards = { earned: {} };
  let last = 0;
  let down = false;
  const events: RewardEvent[] = [
    { kind: "lesson", lesson: 2, done: [2] },
    { kind: "train", right: 10, total: 40, missed: 14, scams: 14 },
    { kind: "lesson", lesson: 2, done: [2] },
    { kind: "deeper", lesson: 2 },
    { kind: "final" },
  ];
  for (const e of events) {
    s = step(s, e).rewards;
    if (totalPoints(s) < last) down = true;
    last = totalPoints(s);
  }
  eq("points never go down", down, false);
}

// --- First load: credit for lessons finished before launch (points on by default, per Itai)
{
  const b = backfill([...range(1, 8), 9], units, D);
  eq("backfill: units 1 done + 2.1: 9 x 10 + 25 = 115 points", totalPoints(b), 115);
  eq("backfill: badges First step + How AI learns", earnedBadges(b).sort(), ["first-step", "unit-1"]);
  eq("backfill: no tester or Go deeper credit", Object.keys(b.earned).some((k) => k.startsWith("first:") || k.startsWith("deeper:")), false);
  eq("backfill with points off: badges only", [totalPoints(backfill(range(1, 8), units, D, false)), earnedBadges(backfill(range(1, 8), units, D, false)).length], [0, 2]);
  eq("backfill: nothing finished = nothing", backfill([], units, D), { earned: {} });
  eq("backfill: hidden units' lessons don't count", totalPoints(backfill([21], units.slice(0, 3), D)), 0);
}

// --- Badges list follows the units on the site
eq("badges: 12 with units 1-4 (incl. Steady week)", allBadges(units).length, 12);
eq("badges: unit 4 hidden -> no 'App builder'", allBadges(units.slice(0, 3)).some((b) => b.name === "App builder"), false);

// --- The new units (Dec 2): badges by key, named from the unit file, listed in course order (position)
{
  const six = [
    { unit: 1, lessons: range(1, 8), badge: null, position: 1 },
    { unit: 2, lessons: range(9, 12), badge: null, position: 2 },
    { unit: 5, lessons: [27, 28, 29], badge: "AI insider", position: 3 },
    { unit: 6, lessons: [30, 31, 32], badge: "Big picture", position: 4 },
    { unit: 3, lessons: range(13, 20), badge: null, position: 5 },
    { unit: 4, lessons: range(21, 26), badge: null, position: 6 },
  ];
  const all = allBadges(six);
  eq("six units: 14 badges", all.length, 14);
  eq("six units: unit badges in course order", all.filter((x) => x.id.startsWith("unit-")).map((x) => [x.id, x.name]), [["unit-1", "How AI learns"], ["unit-2", "Tool user"], ["unit-5", "AI insider"], ["unit-6", "Big picture"], ["unit-3", "Scam detector"], ["unit-4", "App builder"]]);
  eq("six units: 'how' uses the number learners see", [all.find((x) => x.id === "unit-5")?.how, all.find((x) => x.id === "unit-3")?.how, all.find((x) => x.id === "fixed-and-tested")?.how], ["Finish unit 3", "Finish unit 5", "Finish lesson 5.8"]);
  const ids = idsFor({ kind: "lesson", lesson: 29, done: [27, 28, 29] }, six, { earned: {} });
  eq("finishing 3.3 (lesson 29) completes unit key 5: +25 and 'AI insider'", [ids.includes("unit:5"), ids.includes("badge:unit-5")], [true, true]);
  eq("backfill gives the new unit badges too", earnedBadges(backfill([30, 31, 32], six, D)).sort(), ["first-step", "unit-6"]);
}

// --- Toast text
const badges = allBadges(units);
eq("toast: lesson", toastText(["lesson:3", "badge:first-step"], badges), "Lesson done · +10 XP · Badge: First step");
eq("toast: unit", toastText(["lesson:8", "unit:1", "badge:unit-1"], badges), "Lesson done · +35 XP · Badge: How AI learns");
eq("toast: badge only", toastText(["badge:sharp-filter"], badges), "Badge: Sharp filter");
eq("toast: XP only", toastText(["first:final"], badges), "+5 XP");

// --- First-load credit gets one calm toast
{
  const credit = backfill([...range(1, 8), 9], units, D);
  eq("welcome toast: short, one line of points", toastText(Object.keys(credit.earned), badges, true), "Welcome back · +115 XP for lessons you finished");
  eq("welcome toast, badges only (points switch off)", toastText(Object.keys(backfill(range(1, 8), units, D, false).earned), badges, true), "Welcome back · 2 badges for lessons you finished");
}

// --- Earned dates: the learner's own calendar day, not UTC
{
  const evening = new Date("2026-12-02T03:00:00Z"); // Dec 1, 7pm in California
  eq("local date: Dec 1 evening in Pacific is still Dec 1", localIsoDate(evening, "America/Los_Angeles"), "2026-12-01");
  eq("local date: same moment is already Dec 2 in London", localIsoDate(evening, "Europe/London"), "2026-12-02");
  eq("local date: same moment is Dec 2 in Tokyo", localIsoDate(evening, "Asia/Tokyo"), "2026-12-02");
  eq("shown as 'Dec 1' (a calendar day, no time zone shift)", showDate("2026-12-01", new Date("2026-12-05T12:00:00Z")), "Dec 1");
  eq("another year shows the year", showDate("2025-12-31", new Date("2026-12-05T12:00:00Z")), "Dec 31, 2025");
  eq("odd saved text is shown as is", showDate("soon"), "soon");
}

// --- Storage: one ai-academy: key; wiped by Clear and by the under-13 answer
class FakeStorage {
  m = new Map<string, string>();
  get length() {
    return this.m.size;
  }
  key(i: number) {
    return [...this.m.keys()][i] ?? null;
  }
  getItem(k: string) {
    return this.m.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.m.set(k, v);
  }
  removeItem(k: string) {
    this.m.delete(k);
  }
}
{
  eq("key is an ai-academy: key", REWARDS_KEY.startsWith(APP_PREFIX), true);
  const s = new FakeStorage();
  eq("nothing saved = null (first load)", readRewards(s), null);
  saveRewards(s, backfill([1], units, D));
  eq("saved and read back", totalPoints(readRewards(s)!), 10);
  s.setItem(REWARDS_KEY, "{bad");
  eq("bad data = treated as none", readRewards(s), null);
  saveRewards(s, backfill([1], units, D));
  clearAppData(s);
  eq("Clear my progress removes rewards", s.getItem(REWARDS_KEY), null);
  saveRewards(s, backfill([1], units, D));
  forgetEverything(s, new FakeStorage());
  eq("under-13 answer removes rewards", s.getItem(REWARDS_KEY), null);
}
console.log(fails ? `\n${fails} failed` : "\nAll rewards tests passed");
process.exit(fails ? 1 : 0);
