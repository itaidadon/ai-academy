// Lesson progress and lesson locks. Pure logic (storage is passed in), so it can be unit-tested.
// - A lesson counts as done when the learner got all its quiz questions right (retries unlimited).
// - Done lessons are saved in this browser only, under one "ai-academy:" key.
// - A lesson or project that needs earlier lessons stays locked until they are all done,
//   including the lessons those lessons need ("indirect" ones).

/** Saved in localStorage (this device only). "Clear my progress on this device" removes it. */
export const LESSONS_DONE_KEY = "ai-academy:lessons-done:v1";

type StorageLike = Pick<Storage, "getItem" | "setItem">;

/** Lesson numbers marked done on this device, smallest first. Anything odd in storage counts as nothing done. */
export function readDone(s: StorageLike | null): number[] {
  try {
    const raw = s?.getItem(LESSONS_DONE_KEY);
    if (!raw) return [];
    const v: unknown = JSON.parse(raw);
    if (!Array.isArray(v)) return [];
    return [...new Set(v.filter((n): n is number => Number.isInteger(n) && n > 0))].sort((a, b) => a - b);
  } catch {
    return [];
  }
}

/** Marks a lesson done. Returns the new list. Blocked storage: nothing saved, no error. */
export function markDone(s: StorageLike | null, lesson: number): number[] {
  const done = readDone(s);
  if (done.includes(lesson)) return done;
  const next = [...done, lesson].sort((a, b) => a - b);
  try {
    s?.setItem(LESSONS_DONE_KEY, JSON.stringify(next));
  } catch {
    /* storage full or blocked */
  }
  return next;
}

/** Which lessons each lesson needs (direct only), by lesson number. */
export type RequiresMap = Record<number, number[]>;

/**
 * Every lesson needed before something with these direct needs can open, including the
 * lessons those lessons need, in the order to do them: course order when `rank` is given (units by
 * position), else smallest number first. Example: needs [1, 4, 9] and lesson 9 needs 6 -> [1, 4, 6, 9].
 */
export function fullChain(requires: number[], map: RequiresMap, rank?: Record<number, number>): number[] {
  const seen = new Set<number>();
  const visit = (n: number) => {
    if (seen.has(n)) return;
    seen.add(n);
    (map[n] ?? []).forEach(visit);
  };
  requires.forEach(visit);
  const r = (n: number) => rank?.[n] ?? n;
  return [...seen].sort((a, b) => r(a) - r(b) || a - b);
}

/** The lessons still to finish, in order. Empty means it's open. */
export function missingLessons(chain: number[], done: readonly number[]): number[] {
  const d = new Set(done);
  return chain.filter((n) => !d.has(n));
}

/** Takes lesson labels ("1.2"): "lesson 1.2" / "lesson 1.6, then lesson 2.1". */
export function thenList(labels: string[]): string {
  return labels.map((n) => `lesson ${n}`).join(", then ");
}

/** Short label for the home list: "Needs lesson 1.2" / "Needs lessons 1.6 and 2.1" / "Needs lessons 1.1, 1.4 and 2.1". */
export function needsLabel(labels: string[]): string {
  if (labels.length === 0) return "";
  if (labels.length === 1) return `Needs lesson ${labels[0]}`;
  return `Needs lessons ${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]}`;
}

/** Saved work on project 1 (this device only). The home page reads it for "not started / in progress / done". */
export const P1_KEY = "ai-academy:p1-scam-tester:v1";

export type ProjectStatus = "not started" | "in progress" | "done";

/**
 * Project 1 status for the home page, from its saved work (raw JSON or null).
 * Done = every box on its Done checklist is ticked. In progress = any saved work.
 * Just switching tabs doesn't count as starting.
 */
export function projectStatus(raw: string | null, doneCount: number): ProjectStatus {
  if (!raw) return "not started";
  let v: Record<string, unknown>;
  try {
    v = JSON.parse(raw);
    if (!v || typeof v !== "object") return "not started";
  } catch {
    return "not started";
  }
  const ticks = Array.isArray(v.checklist) ? v.checklist : [];
  if (doneCount > 0 && ticks.length >= doneCount && ticks.slice(0, doneCount).every((t) => t === true)) return "done";
  const started =
    ticks.some((t) => t === true) ||
    (typeof v.rulesText === "string" && v.rulesText.trim() !== "") ||
    (typeof v.examplesText === "string" && v.examplesText.trim() !== "") ||
    !!v.lastRun ||
    !!v.final ||
    !!v.learnedFrom ||
    (typeof v.finalRuns === "number" && v.finalRuns > 0);
  return started ? "in progress" : "not started";
}

/** A lesson in course order (visible units only), for the home page's Continue button. */
export type CourseLesson = { n: number; label: string; title: string; slug: string; chain: number[] };

/**
 * The lesson the Continue button points to: the first lesson, in course order, that isn't done
 * and isn't locked. null when everything is done (or nothing can be opened).
 */
export function nextUp(course: CourseLesson[], done: readonly number[]): CourseLesson | null {
  return course.find((l) => !done.includes(l.n) && missingLessons(l.chain, done).length === 0) ?? null;
}

// --- Unit summary page wording (audit Dec 8): it only says "the end of the unit" once every lesson is done.
/** "done" once every lesson of the unit is done on this device; "todo" before that, and before progress is known. */
export function unitStage(lessons: readonly number[], done: readonly number[] | null): "todo" | "done" {
  return done !== null && lessons.length > 0 && lessons.every((n) => done.includes(n)) ? "done" : "todo";
}
export function unitIntroText(position: number, stage: "todo" | "done"): string {
  return stage === "done" ? `You've reached the end of unit ${position}.` : `Here's what's in unit ${position}.`;
}
export function learnedHeadingText(stage: "todo" | "done"): string {
  return stage === "done" ? "What you learned" : "What you'll learn in this unit";
}
