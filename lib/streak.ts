// Day streak (spec: curriculum/points-badges.md §3 and §5; Itai, Dec 1). Pure, so it can be tested
// with any date and time zone.
//
// - A streak day needs real work: a first-time lesson finish, a full quiz redo, or the learner's own
//   tester run after changing a rule line. The caller decides that; this file only counts days.
// - Days are the learner's local calendar days (YYYY-MM-DD).
// - Skip: 1 per Monday–Sunday week, automatic, at most 1 held. A missed day uses it quietly, and a
//   skipped day counts toward the 7 ("Steady week").
// - A miss with no skip starts a new streak (day 1). Best is kept. Nothing else is ever removed.
// - Clock or time-zone changes never reset or double-count: the same or an earlier date changes
//   nothing, and a day only counts as missed if real time has passed too (lastAt), so flying east
//   across the date line doesn't "miss" a day.

export type Streak = {
  count: number;
  best: number;
  /** Last streak day, learner's local date (YYYY-MM-DD). null = never. */
  lastDay: string | null;
  /** When that day was earned (ms since 1970), to tell a real missed day from a time-zone jump. */
  lastAt: number | null;
  /** Skips held (0 or 1). */
  freezes: number;
  /** Monday (YYYY-MM-DD) of the week whose skip was last handed out. */
  freezeWeek: string | null;
};

export const EMPTY_STREAK: Streak = { count: 0, best: 0, lastDay: null, lastAt: null, freezes: 0, freezeWeek: null };
export const STEADY_WEEK = 7;
const DAY_MS = 86_400_000;

const toUtc = (d: string) => Date.parse(`${d}T00:00:00Z`);
export const daysBetween = (a: string, b: string) => Math.round((toUtc(b) - toUtc(a)) / DAY_MS);
export const addDays = (d: string, n: number) => new Date(toUtc(d) + n * DAY_MS).toISOString().slice(0, 10);
/** Monday of the Monday–Sunday week that holds this date. */
export function weekOf(d: string): string {
  const dow = new Date(toUtc(d)).getUTCDay(); // 0 = Sunday
  return addDays(d, -((dow + 6) % 7));
}

/** A new week hands out its skip (at most 1 held). */
function refill(s: Streak, day: string): Streak {
  const w = weekOf(day);
  return s.freezeWeek === w ? s : { ...s, freezes: 1, freezeWeek: w };
}

/** Days really missed between the last streak day and `today`: the calendar gap, capped by real time passed. */
function missedDays(s: Streak, today: string, now: number): number {
  if (!s.lastDay) return 0;
  const calendar = daysBetween(s.lastDay, today) - 1;
  if (calendar <= 0) return 0;
  const real = s.lastAt === null ? calendar : Math.max(0, Math.floor((now - s.lastAt) / DAY_MS));
  return Math.min(calendar, real);
}

export type StreakResult = { streak: Streak; outcome: "same-day" | "earlier" | "started" | "continued" | "skipped" | "restarted"; skipsUsed: number };

/** A streak day of real work happened on `today` (local date) at `now`. */
export function recordDay(s: Streak, today: string, now: number): StreakResult {
  if (s.lastDay && today === s.lastDay) return { streak: s, outcome: "same-day", skipsUsed: 0 };
  if (s.lastDay && today < s.lastDay) return { streak: s, outcome: "earlier", skipsUsed: 0 }; // clock went back: no reset, no count
  if (!s.lastDay || s.count === 0) {
    const n = refill({ ...s, count: 1, best: Math.max(s.best, 1), lastDay: today, lastAt: now }, today);
    return { streak: n, outcome: "started", skipsUsed: 0 };
  }
  let cur = { ...s };
  let used = 0;
  let broken = false;
  const missed = missedDays(s, today, now);
  // Walk the missed days: each needs a skip (a new week brings one). A skipped day counts.
  for (let i = 1; i <= missed; i++) {
    const day = addDays(s.lastDay, i);
    cur = refill(cur, day);
    if (cur.freezes > 0) {
      cur = { ...cur, freezes: cur.freezes - 1, count: cur.count + 1, best: Math.max(cur.best, cur.count + 1) };
      used++;
    } else {
      broken = true;
      break;
    }
  }
  cur = refill(cur, today);
  const count = broken ? 1 : cur.count + 1;
  const next = { ...cur, count, best: Math.max(cur.best, count), lastDay: today, lastAt: now };
  return { streak: next, outcome: broken ? "restarted" : used ? "skipped" : "continued", skipsUsed: used };
}

/**
 * What to show today without changing anything: the current streak if it's still alive (skips
 * would cover the days missed so far), else 0. `best` is always the best so far.
 */
export function viewStreak(s: Streak, today: string, now: number): { count: number; best: number; skips: number; alive: boolean } {
  if (!s.lastDay || s.count === 0) return { count: 0, best: s.best, skips: s.freezes, alive: false };
  if (today <= s.lastDay) return { count: s.count, best: s.best, skips: s.freezes, alive: true };
  // Days missed up to yesterday (today can still be earned).
  const missed = Math.max(0, missedDays(s, today, now));
  let cur = { ...s };
  for (let i = 1; i <= missed; i++) {
    cur = refill(cur, addDays(s.lastDay, i));
    if (cur.freezes > 0) cur = { ...cur, freezes: cur.freezes - 1, count: cur.count + 1 };
    else return { count: 0, best: s.best, skips: 0, alive: false };
  }
  cur = refill(cur, today);
  return { count: cur.count, best: Math.max(s.best, cur.count), skips: cur.freezes, alive: true };
}

/** Reads a saved streak; anything odd becomes "no streak". */
export function readStreak(v: unknown): Streak {
  if (!v || typeof v !== "object") return EMPTY_STREAK;
  const o = v as Record<string, unknown>;
  const day = (x: unknown) => (typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x) ? x : null);
  const n = (x: unknown) => (typeof x === "number" && Number.isFinite(x) && x >= 0 ? Math.floor(x) : 0);
  return {
    count: n(o.count),
    best: Math.max(n(o.best), n(o.count)),
    lastDay: day(o.lastDay),
    lastAt: typeof o.lastAt === "number" && Number.isFinite(o.lastAt) ? o.lastAt : null,
    freezes: Math.min(1, n(o.freezes)),
    freezeWeek: day(o.freezeWeek),
  };
}
