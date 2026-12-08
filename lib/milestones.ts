// XP milestones (Brief #28, design approved by Itai Dec 7; QA final check F1 + F2).
// Five milestones. Each one unlocks an avatar extra (XP only) and a skill title (XP, and for three
// titles a lesson too). Pure (no storage, no clock), so it can be tested.
//
// Kept for good (QA H1 + N1, F2):
// - A milestone is a 0-XP id in rewards.earned: "milestone:sky" ... "milestone:gold".
// - A title is a 0-XP id too: "title:data-sorter" ... "title:bug-fixer", stored the first time it
//   becomes available, so a title never vanishes even if its lesson or its number changes later.
// - On every load and after every award, grantUnlocks() adds any milestone at or below the learner's
//   XP, and any title whose milestone is stored and whose lesson is done, that isn't stored yet.
// - The pickers, the /badges list, the sheet and the toast read the stored ids. Only the "Next" line
//   and the path bar use XP. XP is never spent; nothing here is ever removed.
// "Lesson done" comes from the lessons-done list (progress), not only from the "lesson:N" reward
// ids, because those exist for lessons finished before launch only while BACKFILL_POINTS is on.

import { award, totalPoints, type Rewards } from "./rewards.ts"; // .ts so the Node test runner can load it too

export type ExtraKey = "sky" | "dots" | "pin" | "spark" | "gold";
export type TitleKey = "data-sorter" | "model-tester" | "prompt-writer" | "app-planner" | "bug-fixer";

export type Milestone = {
  key: ExtraKey;
  xp: number;
  extra: string;
  title: string;
  titleKey: TitleKey;
  /** The title also needs this lesson (running id) and its learner-facing label. */
  needs?: { lesson: number; label: string };
  /** One line for the title picker. */
  means: string;
};

/** The five milestones, in order. Lesson labels: lesson 4 = 1.4, 9 = 2.1, 12 = 2.4 (checked by the tests). */
export const MILESTONES: readonly Milestone[] = [
  { key: "sky", xp: 50, extra: "Sky ring", title: "Data sorter", titleKey: "data-sorter", means: "You know AI learns from examples, not from rules." },
  { key: "dots", xp: 150, extra: "Dot grid", title: "Model tester", titleKey: "model-tester", needs: { lesson: 4, label: "1.4" }, means: "You test a model on data it has never seen." },
  { key: "pin", xp: 200, extra: "Check pin", title: "Prompt writer", titleKey: "prompt-writer", needs: { lesson: 9, label: "2.1" }, means: "You write clear, short prompts." },
  { key: "spark", xp: 300, extra: "Spark", title: "App planner", titleKey: "app-planner", needs: { lesson: 12, label: "2.4" }, means: "You know what an online app needs: code, hosting, a database." },
  { key: "gold", xp: 500, extra: "Gold ring", title: "Bug fixer", titleKey: "bug-fixer", means: "You find what breaks, fix one thing, then test again." },
];

/** The path bar ends here. */
export const PATH_END = 500;

export const milestoneId = (k: ExtraKey) => `milestone:${k}`;
export const titleId = (k: TitleKey) => `title:${k}`;

export const extraUnlocked = (r: Rewards | null, k: ExtraKey) => !!r && milestoneId(k) in r.earned;
export const titleUnlocked = (r: Rewards | null, k: TitleKey) => !!r && titleId(k) in r.earned;

/** Is this milestone's lesson done? From progress (and, as a second source, the stored lesson id). */
export function lessonDoneFor(m: Milestone, r: Rewards | null, done: readonly number[]): boolean {
  if (!m.needs) return true;
  return done.includes(m.needs.lesson) || (!!r && `lesson:${m.needs.lesson}` in r.earned);
}

/**
 * The unlock ids that are due and not stored yet: milestones at or below the XP, then titles whose
 * milestone is (or is about to be) stored and whose lesson is done.
 */
export function dueUnlocks(r: Rewards, done: readonly number[], milestones: readonly Milestone[] = MILESTONES): string[] {
  const xp = totalPoints(r);
  const ids: string[] = [];
  for (const m of milestones) {
    const mid = milestoneId(m.key);
    const reached = mid in r.earned || xp >= m.xp;
    if (reached && !(mid in r.earned)) ids.push(mid);
    const tid = titleId(m.titleKey);
    if (reached && !(tid in r.earned) && lessonDoneFor(m, r, done)) ids.push(tid);
  }
  return ids;
}

/** Stores every due unlock (0 XP each). Returns the new rewards and only the ids stored now. */
export function grantUnlocks(r: Rewards, done: readonly number[], today: string, milestones: readonly Milestone[] = MILESTONES): { rewards: Rewards; newly: string[] } {
  return award(r, dueUnlocks(r, done, milestones), today);
}

/** The title picker's state for one title. */
export type TitleState = "unlocked" | "needs-both" | "needs-xp" | "needs-lesson";
export function titleState(m: Milestone, r: Rewards | null, done: readonly number[]): TitleState {
  if (titleUnlocked(r, m.titleKey)) return "unlocked";
  const lessonOk = lessonDoneFor(m, r, done);
  if (extraUnlocked(r, m.key)) return lessonOk ? "unlocked" : "needs-lesson";
  return lessonOk ? "needs-xp" : "needs-both";
}

/** The locked title's line: "Reach 150 XP and finish lesson 1.4", "Reach 50 XP" or "Finish lesson 1.4". */
export function titleHint(m: Milestone, s: TitleState): string {
  if (s === "needs-both" && m.needs) return `Reach ${m.xp} XP and finish lesson ${m.needs.label}`;
  if (s === "needs-lesson" && m.needs) return `Finish lesson ${m.needs.label}`;
  if (s === "unlocked") return m.means;
  return `Reach ${m.xp} XP`;
}

/** The next milestone: the first one not stored and above the XP (uses XP: only "Next" and the bar do). */
export function nextMilestone(r: Rewards | null): Milestone | null {
  const xp = r ? totalPoints(r) : 0;
  return MILESTONES.find((m) => !extraUnlocked(r, m.key) && xp < m.xp) ?? null;
}

/**
 * The "Next" line on /badges (F1: it never promises a title that waits on a lesson, and "all done"
 * reads the title state, not XP alone). No countdown: it names the milestone, never "N to go".
 */
export function nextLine(r: Rewards | null, done: readonly number[]): string {
  const xp = r ? totalPoints(r) : 0;
  const stored = MILESTONES.filter((m) => extraUnlocked(r, m.key)).length;
  if (xp === 0 && stored === 0) return "Finish a lesson to start. Your first extra comes at 50 XP.";
  const n = nextMilestone(r);
  if (n) {
    if (titleUnlocked(r, n.titleKey)) return `Next at ${n.xp} XP: ${n.extra}.`;
    if (n.needs && !lessonDoneFor(n, r, done)) return `Next at ${n.xp} XP: ${n.extra}. The title “${n.title}” comes after lesson ${n.needs.label}.`;
    return `Next at ${n.xp} XP: ${n.extra} and the title “${n.title}”.`;
  }
  const waiting = MILESTONES.filter((m) => titleState(m, r, done) !== "unlocked");
  if (!waiting.length) return "You’ve unlocked all 5 extras and titles. They’re yours to keep.";
  // Every extra is unlocked, but a title still waits on its lesson.
  return ["You’ve unlocked all 5 extras.", ...waiting.map((m) => `The title “${m.title}” comes after lesson ${m.needs?.label}.`)].join(" ");
}

/** One unlock message per milestone in `newly`: what the toast and the lesson-end sheet say. */
export type Unlock = { m: Milestone; extra: boolean; title: boolean };
export function unlocksIn(newly: readonly string[]): Unlock[] {
  const set = new Set(newly);
  return MILESTONES.map((m) => ({ m, extra: set.has(milestoneId(m.key)), title: set.has(titleId(m.titleKey)) })).filter((u) => u.extra || u.title);
}

/** Toast line: "Unlocked: Sky ring · Data sorter", "Unlocked: Sky ring" or "Unlocked: the title “Data sorter”". */
export function unlockToast(u: Unlock): string {
  if (u.extra && u.title) return `Unlocked: ${u.m.extra} · ${u.m.title}`;
  if (u.extra) return `Unlocked: ${u.m.extra}`;
  return `Unlocked: the title “${u.m.title}”`;
}

/**
 * First page load with several unlocks at once (QA L3): one calm line instead of one per milestone,
 * e.g. "New on Me: 4 extras, 2 titles." (30 characters at most, one line at 375px). Returns null for a single unlock (it keeps its own line).
 */
export function unlockSummary(newly: readonly string[]): string | null {
  const u = unlocksIn(newly);
  if (u.length < 2) return null;
  const e = u.filter((x) => x.extra).length;
  const t = u.filter((x) => x.title).length;
  const parts = [e && `${e} ${e === 1 ? "extra" : "extras"}`, t && `${t} ${t === 1 ? "title" : "titles"}`].filter(Boolean);
  return `New on Me: ${parts.join(", ")}.`;
}

/** Lesson-end sheet line: "Unlocked: Dot grid and the title “Model tester”" (or one of the two). */
export function unlockSheetLine(u: Unlock): string {
  if (u.extra && u.title) return `Unlocked: ${u.m.extra} and the title “${u.m.title}”`;
  if (u.extra) return `Unlocked: ${u.m.extra}`;
  return `Unlocked: the title “${u.m.title}”`;
}

// ---- What the learner wears (their own choice, saved on this device only) ----

/** Saved in localStorage under the app prefix, so "Clear my progress" and the under-13 answer remove it. */
export const WEAR_KEY = "ai-academy:wear:v1";

/** One ring at a time (Sky or Gold); Dot grid, Check pin and Spark each on or off; one title or none. */
export type Wear = { ring?: "sky" | "gold"; dots?: boolean; pin?: boolean; spark?: boolean; title?: TitleKey };

const TITLE_KEYS = MILESTONES.map((m) => m.titleKey) as readonly string[];

/** Reads saved choices; anything odd is dropped field by field. */
export function readWear(raw: string | null): Wear {
  if (!raw) return {};
  try {
    const o = JSON.parse(raw) as Record<string, unknown>;
    const w: Wear = {};
    if (o?.ring === "sky" || o?.ring === "gold") w.ring = o.ring;
    if (o?.dots === true) w.dots = true;
    if (o?.pin === true) w.pin = true;
    if (o?.spark === true) w.spark = true;
    if (typeof o?.title === "string" && TITLE_KEYS.includes(o.title)) w.title = o.title as TitleKey;
    return w;
  } catch {
    return {};
  }
}

/** Is this extra being worn? */
export const isWorn = (w: Wear, k: ExtraKey) => (k === "sky" || k === "gold" ? w.ring === k : !!w[k]);

/** Turns one extra on or off. A ring replaces the other ring (one ring at a time). */
export function toggleExtra(w: Wear, k: ExtraKey): Wear {
  const out = { ...w };
  if (k === "sky" || k === "gold") {
    if (out.ring === k) delete out.ring;
    else out.ring = k;
  } else if (out[k]) delete out[k];
  else out[k] = true;
  return out;
}

/** What actually shows: only extras and a title that are unlocked (stored). */
export function shownWear(w: Wear, r: Rewards | null): Wear {
  const out: Wear = {};
  if (w.ring && extraUnlocked(r, w.ring)) out.ring = w.ring;
  for (const k of ["dots", "pin", "spark"] as const) if (w[k] && extraUnlocked(r, k)) out[k] = true;
  if (w.title && titleUnlocked(r, w.title)) out.title = w.title;
  return out;
}

export const titleName = (k: TitleKey | undefined) => MILESTONES.find((m) => m.titleKey === k)?.title ?? null;
