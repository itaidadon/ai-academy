// Points and badges (spec: curriculum/points-badges.md, approved by Itai Dec 1).
// Pure (storage and clock passed in), so it can be tested. This browser only: no accounts, no
// leaderboard, no streak. Only the learner's own actions earn anything: finishing a quiz, pressing a
// tester button, opening Go deeper. Nothing is ever taken away, and a redo earns nothing.

/** Saved in localStorage. "Clear my progress" and the under-13 answer wipe every ai-academy: key. */
export const REWARDS_KEY = "ai-academy:rewards:v1";

/**
 * Lessons and units finished before rewards launched get full credit on first load: points AND badges
 * (+10 per lesson, +25 per finished unit), once. Itai, Dec 1 (the spec's §5 is being updated to match).
 * Set to false for "badges only". Tester work from before launch never counts either way.
 */
export const BACKFILL_POINTS = true;

export type Rewards = { earned: Record<string, string> };

/** What the learner did. Everything else (Catch me up, visiting a page) is not an event. */
export type RewardEvent =
  | { kind: "lesson"; lesson: number; done: readonly number[] } // a quiz finished for the first time
  | { kind: "train"; right: number; total: number; missed: number; scams: number } // pressed "Run on training messages"
  | { kind: "final" } // pressed "Run final test" (and confirmed)
  | { kind: "learn" } // pressed "Learn from examples"
  | { kind: "deeper"; lesson: number }; // opened Go deeper

/** A unit: its number and its lessons' running ids. */
export type UnitLessons = { unit: number; lessons: number[] };

export type Badge = { id: string; name: string; how: string };

/** Badge names and unit numbers from the spec. Unit badges only show for units that are on the site. */
const UNIT_BADGES: Record<number, { id: string; name: string }> = {
  1: { id: "unit-1", name: "How AI learns" },
  2: { id: "unit-2", name: "Tool user" },
  3: { id: "unit-3", name: "Scam detector" },
  4: { id: "unit-4", name: "App builder" },
};
const FIXED_AND_TESTED_LESSON = 20; // lesson 3.8
const DEEP_DIVER_COUNT = 5;

export function allBadges(units: UnitLessons[]): Badge[] {
  const has = (n: number) => units.some((u) => u.unit === n);
  const unit = (n: number): Badge[] => (has(n) ? [{ ...UNIT_BADGES[n], how: `Finish unit ${n}` }] : []);
  return [
    { id: "first-step", name: "First step", how: "Finish a lesson" },
    ...unit(1),
    ...unit(2),
    ...(has(3)
      ? [
          { id: "first-catch", name: "First catch", how: "Your rules catch a scam in a training run" },
          { id: "sharp-filter", name: "Sharp filter", how: "Get 36 of 40 or better in a training run" },
          { id: "exam-day", name: "Exam day", how: "Take the final test" },
          { id: "fixed-and-tested", name: "Fixed and tested", how: "Finish lesson 3.8" },
        ]
      : []),
    ...unit(3),
    ...unit(4),
    { id: "curious", name: "Curious", how: "Open a Go deeper" },
    { id: "deep-diver", name: "Deep diver", how: `Open Go deeper in ${DEEP_DIVER_COUNT} lessons` },
  ];
}

/** Points for an earned id: "lesson:N" 10, "unit:N" 25, "first:train|final|learn" 5, "deeper:N" 2, badges 0. */
export function pointsFor(id: string): number {
  if (id.startsWith("lesson:")) return 10;
  if (id.startsWith("unit:")) return 25;
  if (id.startsWith("first:")) return 5;
  if (id.startsWith("deeper:")) return 2;
  return 0;
}

export const totalPoints = (r: Rewards): number => Object.keys(r.earned).reduce((n, id) => n + pointsFor(id), 0);
export const earnedBadges = (r: Rewards): string[] => Object.keys(r.earned).filter((id) => id.startsWith("badge:")).map((id) => id.slice(6));

const unitDone = (u: UnitLessons, done: readonly number[]) => u.lessons.length > 0 && u.lessons.every((n) => done.includes(n));

/** The ids an event earns (some may be earned already; award() keeps only new ones). */
export function idsFor(e: RewardEvent, units: UnitLessons[], r: Rewards): string[] {
  switch (e.kind) {
    case "lesson": {
      const ids = [`lesson:${e.lesson}`, "badge:first-step"];
      if (e.lesson === FIXED_AND_TESTED_LESSON) ids.push("badge:fixed-and-tested");
      // Unit points and badge only when every lesson of that unit is done.
      const u = units.find((x) => x.lessons.includes(e.lesson));
      if (u && unitDone(u, e.done)) {
        ids.push(`unit:${u.unit}`);
        if (UNIT_BADGES[u.unit]) ids.push(`badge:${UNIT_BADGES[u.unit].id}`);
      }
      return ids;
    }
    case "train": {
      const ids = ["first:train"];
      if (e.missed < e.scams) ids.push("badge:first-catch");
      if (e.total === 40 ? e.right >= 36 : e.right / e.total >= 0.9) ids.push("badge:sharp-filter");
      return ids;
    }
    case "final":
      return ["first:final", "badge:exam-day"];
    case "learn":
      return ["first:learn"];
    case "deeper": {
      const ids = [`deeper:${e.lesson}`, "badge:curious"];
      const opened = new Set(Object.keys(r.earned).filter((id) => id.startsWith("deeper:")));
      opened.add(`deeper:${e.lesson}`);
      if (opened.size >= DEEP_DIVER_COUNT) ids.push("badge:deep-diver");
      return ids;
    }
  }
}

/** Adds what's new. Returns the new state and only the ids earned now (nothing is ever removed). */
export function award(r: Rewards, ids: string[], today: string): { rewards: Rewards; newly: string[] } {
  const newly = [...new Set(ids)].filter((id) => !(id in r.earned));
  if (!newly.length) return { rewards: r, newly };
  const earned = { ...r.earned };
  for (const id of newly) earned[id] = today;
  return { rewards: { earned }, newly };
}

/**
 * First load (no rewards saved yet): lessons finished before rewards launched earn their badges
 * ("First step", unit badges, "Fixed and tested") and, with BACKFILL_POINTS on, their points.
 * Tester work from before never counts.
 */
export function backfill(done: readonly number[], units: UnitLessons[], today: string, withPoints = BACKFILL_POINTS): Rewards {
  const ids: string[] = [];
  if (done.length) ids.push("badge:first-step");
  if (done.includes(FIXED_AND_TESTED_LESSON)) ids.push("badge:fixed-and-tested");
  for (const u of units) {
    if (!unitDone(u, done)) continue;
    if (UNIT_BADGES[u.unit]) ids.push(`badge:${UNIT_BADGES[u.unit].id}`);
    if (withPoints) ids.push(`unit:${u.unit}`);
  }
  if (withPoints) for (const n of done) if (units.some((u) => u.lessons.includes(n))) ids.push(`lesson:${n}`);
  return award({ earned: {} }, ids, today).rewards;
}

type StorageLike = Pick<Storage, "getItem" | "setItem">;

/** Saved rewards, or null if none saved yet (first load). Odd data counts as none. */
export function readRewards(s: StorageLike | null): Rewards | null {
  try {
    const raw = s?.getItem(REWARDS_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw);
    if (!v || typeof v !== "object" || typeof v.earned !== "object" || v.earned === null) return null;
    const earned: Record<string, string> = {};
    for (const [k, d] of Object.entries(v.earned)) if (typeof k === "string" && typeof d === "string") earned[k] = d;
    return { earned };
  } catch {
    return null;
  }
}

export function saveRewards(s: StorageLike | null, r: Rewards) {
  try {
    s?.setItem(REWARDS_KEY, JSON.stringify(r));
  } catch {
    /* storage full or blocked: rewards just aren't kept */
  }
}

/**
 * Toast text: "Lesson done · +10", "Badge: Sharp filter"; several merge into one line.
 * welcome: the first-load credit for lessons finished before rewards launched.
 */
export function toastText(newly: string[], badges: Badge[], welcome = false): string {
  const pts = newly.reduce((n, id) => n + pointsFor(id), 0);
  const parts: string[] = [];
  if (welcome) {
    // Kept short so it fits in 2 lines on a 375 px phone; the badges are on the badges page.
    const n = newly.filter((id) => id.startsWith("badge:")).length;
    return pts ? `Welcome back · +${pts} points for lessons you finished` : `Welcome back · ${n} ${n === 1 ? "badge" : "badges"} for lessons you finished`;
  }
  if (newly.some((id) => id.startsWith("lesson:"))) parts.push(`Lesson done · +${pts}`);
  else if (newly.some((id) => id.startsWith("unit:"))) parts.push(`Unit done · +${pts}`);
  else if (pts) parts.push(`+${pts} points`);
  for (const id of newly.filter((x) => x.startsWith("badge:"))) {
    const b = badges.find((x) => x.id === id.slice(6));
    if (b) parts.push(`Badge: ${b.name}`);
  }
  return parts.join(" · ");
}

/** A date as YYYY-MM-DD in a time zone (default: this device's), not UTC. */
export function localIsoDate(d: Date = new Date(), timeZone?: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** "Dec 1" (or "Dec 1, 2027" in another year) from a saved YYYY-MM-DD, read as a calendar date. */
export function showDate(iso: string, now: Date = new Date()): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12));
  const sameYear = Number(m[1]) === now.getFullYear();
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric", ...(sameYear ? {} : { year: "numeric" }) }).format(d);
}
