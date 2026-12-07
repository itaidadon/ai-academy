// First-visit intro (Brief #27). Pure logic, so it can be unit-tested; the screens are in
// components/onboarding/onboarding.tsx.
//
// What a visitor sees before the page:
// - A saved age answer (any bracket, old or new): nothing, the page shows. Existing learners always
//   have one (the age question was required), so they land where they were going, with XP, badges and
//   streak untouched.
// - No age answer on a fresh device: the intro (7 short screens).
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

export const INTRO_STEPS = 7;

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
