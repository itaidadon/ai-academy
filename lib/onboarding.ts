// First-visit intro (Brief #27). Pure logic, so it can be unit-tested; the screens are in
// components/onboarding/onboarding.tsx.
//
// What a visitor sees before the page:
// - A saved age answer (any bracket, old or new): nothing, the page shows. Existing learners always
//   have one (the age question was required), so they land where they were going, with XP, badges and
//   streak untouched.
// - No age answer on a fresh device: the intro (8 short screens).
// - No age answer, but the app saved other things here (progress, profile, theme...) or the learner
//   pressed "Change": just the age question, as before. So an existing learner is never put through
//   the intro by surprise.
// - "Replay intro" on Me: the intro again, until it's finished or Back on screen 1 returns to Me.
//
// Nothing is written while the intro runs. Finishing it saves the age range, plus the nickname and
// avatar if picked, all on this device only. So "age saved" means "intro done", and no extra key is
// needed (the privacy page lists everything that is stored). Under 13 saves nothing and removes
// anything saved here before.
import { AGE_KEY, APP_PREFIX, isOpenPath, type SavedAge } from "./age-gate.ts";
import { cleanNickname } from "./profile.ts";

export const INTRO_STEPS = 8;

/** One swipe card: title and line (copy v2.1, word for word), its screenshot and which edge of it stays in view. */
export type IntroCard = { title: string; line: string; src: string; anchor: "top" | "bottom" | "center" };

const card = (title: string, line: string, name: string, anchor: IntroCard["anchor"]): IntroCard => ({ title, line, src: `/intro/${name}.webp`, anchor });

/** Swipe cards on screens 5, 6 and 8 (claude/onboarding/27-copy-v2.md v2.1; anchors from the design's shots-meta.json). */
export const INTRO_CARDS = {
  5: [
    card("Units", "Each unit is one big topic, like How AI learns.", "s5-1-units", "top"),
    card("Lessons", "Each lesson takes 6 to 8 minutes.", "s5-2-lessons", "top"),
    card("Try it", "Each lesson has a Try it part where you sort, guess or train.", "s5-3-tryit", "bottom"),
    card("Quick check", "Three quick questions, every answer explained, and you can retry.", "s5-4-quick", "bottom"),
  ],
  6: [
    card("XP", "Get +10 XP for each lesson you finish and +25 XP for a whole unit. XP milestones unlock avatar extras and titles.", "s6-1-xp", "center"),
    card("Day streak", "Finish a lesson on a day to count it, with one free skip each week if you miss a day.", "s6-2-streak", "top"),
    card("Badges", "Badges start gray and light up when you earn them.", "s6-3-badges", "top"),
  ],
  8: [
    card("Home", "Your next lesson, your streak and this week's project, all in one place.", "s8-1-home", "bottom"),
    card("Course map", "Tap Course to see every unit and lesson on one path.", "s8-2-course", "bottom"),
    card("Word vault", "Tap Words to find every AI word you've unlocked.", "s8-3-vault", "bottom"),
    card("My builds", "Tap My builds to see what you've made, with your XP and streak.", "s8-4-builds", "bottom"),
    card("Badges", "Tap your XP or streak at the top to see every badge.", "s8-5-badges", "top"),
    card("Me", "Tap your avatar at the top to change your nickname, avatar or theme.", "s8-6-me", "top"),
  ],
} as const satisfies Record<5 | 6 | 8, readonly IntroCard[]>;

/** The screen 7 picture (decorative, shown whole with a bottom fade). */
export const INTRO_MAP = { src: "/intro/s7-course-map.webp", width: 750, height: 722 };

/** Screen-reader label of a card (and of the live region when the card changes). */
export const cardLabel = (i: number, n: number) => `Card ${i + 1} of ${n}`;

/**
 * Where a horizontal drag ends up: one card on if it went past 40 px (or 20% of the width, whichever is
 * smaller), never past either end (no looping).
 */
export function swipeTarget(index: number, count: number, dx: number, width: number): number {
  if (Math.abs(dx) <= Math.min(40, width * 0.2)) return index;
  return Math.max(0, Math.min(count - 1, index + (dx < 0 ? 1 : -1)));
}

/**
 * Privacy page "Back to the intro": only when Privacy was opened from the intro's age screen (kept in
 * memory, so a reload, footer link or direct visit never shows it), and the intro is still due: no age
 * saved yet, or a replay is running.
 */
export function showBackToIntro(ret: { path: string } | null, ageStatus: "unknown" | "ask" | string, replaying: boolean): boolean {
  if (!ret || ageStatus === "unknown") return false;
  return ageStatus === "ask" || replaying;
}

export type EntryView = "unknown" | "none" | "intro" | "age";

export type EntryInput = {
  /** "unknown" while the page is built on the server (nothing is known yet). */
  age: SavedAge | null | "unknown";
  /** The app saved something else on this device (progress, rewards, profile, settings). */
  hasOtherData: boolean;
  /** "Change" was pressed (footer or Me): ask the age question only. */
  changing: boolean;
  /** "Replay intro" was pressed on Me. */
  replaying: boolean;
  pathname: string;
};

export function entryView({ age, hasOtherData, changing, replaying, pathname }: EntryInput): EntryView {
  if (age === "unknown") return "unknown";
  // /about and /privacy can always be read, even during a replay (the age screen links to /privacy).
  if (isOpenPath(pathname)) return "none";
  if (replaying) return "intro";
  if (age !== null) return "none";
  return changing || hasOtherData ? "age" : "intro";
}

type ListableStorage = Pick<Storage, "getItem"> & { readonly length: number; key(i: number): string | null };

/** True if this device holds any of the app's keys other than the age answer. */
export function hasOtherAppData(s: ListableStorage | null): boolean {
  if (!s) return false;
  try {
    for (let i = 0; i < s.length; i++) {
      const k = s.key(i);
      if (k && k.startsWith(APP_PREFIX) && k !== AGE_KEY) return true;
    }
  } catch {
    return false;
  }
  return false;
}

/** The nickname screen's message for what's typed (copy: claude/onboarding/27-copy.md), or "" if fine. */
export function nicknameError(v: string): string {
  const t = v.replace(/\s+/g, " ").trim();
  if (!t) return "";
  if (t.length > 20) return "Keep it to 20 characters or fewer.";
  if (cleanNickname(t) === null) return "Use letters, numbers and spaces only.";
  return "";
}

/** What Continue on the nickname screen keeps: the cleaned name, or undefined (empty = no name). */
export function nicknameFromField(v: string): string | undefined {
  return cleanNickname(v) ?? undefined;
}
