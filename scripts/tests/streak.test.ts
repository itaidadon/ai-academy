// Day streak (curriculum/points-badges.md §3, §5), with made-up dates and times.
// Run: node --experimental-strip-types scripts/tests/streak.test.ts
import { EMPTY_STREAK, addDays, readStreak, recordDay, viewStreak, weekOf, type Streak } from "../../lib/streak.ts";
import { applyStreakDay, isStreakDay, readRewards, saveRewards, totalPoints, type Rewards } from "../../lib/rewards.ts";
import { clearAppData } from "../../lib/age-gate.ts";

let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : `\n     got  ${JSON.stringify(got)}\n     want ${JSON.stringify(want)}`}`);
};
// Noon on a date in California (UTC-8 in winter), as "now".
const noon = (d: string) => Date.parse(`${d}T20:00:00Z`);
const day = (s: Streak, d: string, at = noon(d)) => recordDay(s, d, at);
// Walk a list of active days from scratch.
const walk = (days: string[]) => days.reduce((s, d) => day(s, d).streak, EMPTY_STREAK);

eq("week starts on Monday (Wed Dec 2 2026 -> Mon Nov 30)", [weekOf("2026-12-02"), weekOf("2026-11-30"), weekOf("2026-12-06")], ["2026-11-30", "2026-11-30", "2026-11-30"]);

// --- Counting
let r = day(EMPTY_STREAK, "2026-12-01");
eq("first day: streak 1, this week's skip ready", [r.outcome, r.streak.count, r.streak.freezes], ["started", 1, 1]);
r = day(r.streak, "2026-12-02");
eq("next day: 2", [r.outcome, r.streak.count], ["continued", 2]);
eq("same day again: no double count", [day(r.streak, "2026-12-02", noon("2026-12-02") + 3600_000).outcome, day(r.streak, "2026-12-02").streak.count], ["same-day", 2]);

// --- Skips: 1 per Monday-Sunday week, max 1 held, a skipped day counts
{
  const s = walk(["2026-11-30", "2026-12-01"]); // Mon, Tue: count 2
  const skip = day(s, "2026-12-03"); // Wed missed, Thu active
  eq("one missed day: skip used quietly, the skipped day counts (2 + 1 + 1 = 4)", [skip.outcome, skip.streak.count, skip.streak.freezes, skip.skipsUsed], ["skipped", 4, 0, 1]);
  const again = day(skip.streak, "2026-12-05"); // Fri missed, no skip left this week
  eq("second miss in the same week: new streak, day 1, best kept", [again.outcome, again.streak.count, again.streak.best], ["restarted", 1, 4]);
  const two = day(s, "2026-12-04"); // Wed + Thu missed: only 1 skip
  eq("two missed days with 1 skip: new streak (best 3: the skipped Wednesday counted)", [two.outcome, two.streak.count, two.streak.best], ["restarted", 1, 3]);
  const nextWeek = walk(["2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"]); // Thu-Sun
  const used = day(nextWeek, "2026-12-08"); // Mon Dec 7 missed: the new week's skip covers it
  eq("a new week brings a new skip (Monday missed is covered)", [used.outcome, used.streak.count], ["skipped", 6]);
  const held = walk(["2026-11-30"]); // skip for week of Nov 30
  const twoWeeks = day(held, "2026-12-09"); // misses Dec 1..8: one skip held, Dec 2 breaks it
  eq("skips don't pile up: at most 1 held", twoWeeks.outcome, "restarted");
}

// --- 7 days (a skip counts) -> Steady week, kept for good
{
  let rw: Rewards = { earned: {} };
  let newly: string[] = [];
  for (const d of ["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-04", "2026-12-05", "2026-12-06"]) ({ rewards: rw, newly } = applyStreakDay(rw, d, noon(d)));
  eq("Mon-Wed, skip Thu, Fri-Sun: 7 days -> 'Steady week'", [rw.streak!.count, newly], [7, ["badge:steady-week"]]);
  const after = applyStreakDay(rw, "2026-12-09", noon("2026-12-09")); // Dec 7 skipped (new week), Dec 8 missed -> new streak
  eq("a later reset keeps the badge, the XP and the best", [after.result.outcome, "badge:steady-week" in after.rewards.earned, totalPoints(after.rewards), after.rewards.streak!.best], ["restarted", true, totalPoints(rw), 8]);
}

// --- Clock and time-zone changes never reset or double-count
{
  const s = walk(["2026-12-01", "2026-12-02"]); // Dec 2, noon California
  eq("clock set back a day: no reset, no count", [day(s, "2026-12-01").outcome, day(s, "2026-12-01").streak], ["earlier", s]);
  // Dec 2 23:00 California, then 8 hours later in Tokyo it's already Dec 4 local: a calendar day was "skipped" but no real day passed.
  const late = recordDay(walk(["2026-12-01"]), "2026-12-02", Date.parse("2026-12-03T07:00:00Z"));
  const tokyo = recordDay(late.streak, "2026-12-04", Date.parse("2026-12-03T15:00:00Z"));
  eq("flying east (calendar jumps 2 days, 8 real hours): just the next day, no skip used", [tokyo.outcome, tokyo.streak.count, tokyo.skipsUsed], ["continued", 3, 0]);
  // Flying west: Tokyo Dec 4 recorded, then California says Dec 3.
  const west = recordDay(tokyo.streak, "2026-12-03", Date.parse("2026-12-03T22:00:00Z"));
  eq("flying west (date goes back): no change", [west.outcome, west.streak.count], ["earlier", 3]);
  eq("...and the next real day counts once", [recordDay(west.streak, "2026-12-05", noon("2026-12-05")).streak.count], [4]);
  // A real 2-day gap still uses the skip.
  const real = recordDay(walk(["2026-12-01"]), "2026-12-03", noon("2026-12-03"));
  eq("a real missed day still uses the skip", [real.outcome, real.skipsUsed], ["skipped", 1]);
}

// --- What home shows today (without changing anything)
{
  const s = walk(["2026-12-01", "2026-12-02"]);
  eq("view: active today", viewStreak(s, "2026-12-02", noon("2026-12-02")), { count: 2, best: 2, skips: 1, alive: true });
  eq("view: missed yesterday but the skip covers it", viewStreak(s, "2026-12-04", noon("2026-12-04")), { count: 3, best: 3, skips: 0, alive: true });
  eq("view: too many missed days -> 0 (best kept)", viewStreak(s, "2026-12-06", noon("2026-12-06")), { count: 0, best: 2, skips: 0, alive: false });
  eq("view: never started", viewStreak(EMPTY_STREAK, "2026-12-02", noon("2026-12-02")).alive, false);
}

// --- Which actions count
eq("streak days: first finish, full quiz (incl. redo), tester run after a rule change", [
  isStreakDay({ kind: "lesson", lesson: 1, done: [1] }),
  isStreakDay({ kind: "quiz", lesson: 1 }),
  isStreakDay({ kind: "train", right: 30, total: 40, missed: 3, scams: 14, changed: true }),
], [true, true, true]);
eq("not streak days: same rules re-run, final test, Learn, Go deeper", [
  isStreakDay({ kind: "train", right: 30, total: 40, missed: 3, scams: 14, changed: false }),
  isStreakDay({ kind: "final" }),
  isStreakDay({ kind: "learn" }),
  isStreakDay({ kind: "deeper", lesson: 1 }),
], [false, false, false, false]);

// --- Storage: inside the rewards key; junk is safe; Clear wipes it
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
  const st = new FakeStorage();
  const rw = applyStreakDay({ earned: {} }, "2026-12-01", noon("2026-12-01")).rewards;
  saveRewards(st, rw);
  eq("saved under ai-academy:rewards:v1 with the streak", [[...st.m.keys()], readRewards(st)!.streak!.count], [["ai-academy:rewards:v1"], 1]);
  eq("junk streak data -> no streak", readStreak({ count: "lots", lastDay: "yesterday" }), EMPTY_STREAK);
  clearAppData(st);
  eq("Clear my progress wipes the streak", st.m.size, 0);
}
eq("addDays across a month", addDays("2026-11-30", 2), "2026-12-02");
console.log(fails ? `\n${fails} failed` : "\nAll streak tests passed");
process.exit(fails ? 1 : 0);
