// Age check on first visit. Pure logic (storage is passed in), so it can be unit-tested.
// - Under 13: a kind refusal, and nothing is stored anywhere.
// - 13 and older: the age range is saved in this browser only, so we don't ask again.
// Brackets (Itai, Dec 7, Brief #27): Under 13 / 13 to 17 / 18 to 24 / 25 or older.
// Older saves: "13-15" and "16-17" become "13-17"; "18+" is kept (the learner is 13 or older, so
// they're never asked again by surprise) but shows "Not set" on Me, where they can pick 18-24 or 25+.
import { ADULT_SAVES } from "./audience.ts";

export type AgeChoice = "under-13" | "13-17" | "18-24" | "25+";
export type AgeRange = Exclude<AgeChoice, "under-13">;
/** An answer saved before Brief #27 that has no new bracket: 13 or older, range not set. */
export type LegacyAdult = "18+";
/** What can be saved on this device: a range, or the old "18+". */
export type SavedAge = AgeRange | LegacyAdult;

export const AGE_CHOICES: { value: AgeChoice; label: string }[] = [
  { value: "under-13", label: "Under 13" },
  { value: "13-17", label: "13 to 17" },
  { value: "18-24", label: "18 to 24" },
  { value: "25+", label: "25 or older" },
];

export const AGE_LABEL: Record<AgeRange, string> = { "13-17": "13 to 17", "18-24": "18 to 24", "25+": "25 or older" };

/** The words for a saved answer, or null for "Not set" (no answer, or the old "18+"). */
export function ageLabel(v: SavedAge | null | undefined): string | null {
  return v && isAgeRange(v) ? AGE_LABEL[v] : null;
}

/** Old saved values that map straight onto a new bracket. */
export const LEGACY_AGE_MAP: Record<string, AgeRange> = { "13-15": "13-17", "16-17": "13-17" };
export const LEGACY_ADULT: LegacyAdult = "18+";

/** Saved in localStorage (this device only). */
export const AGE_KEY = "ai-academy:age-range:v1";
/**
 * Runs in <head> before the page shows (app/layout.tsx): maps an old saved bracket to the new one,
 * then, if this device hasn't answered the age question, hides the content so it doesn't flash before
 * the intro or the question appears. /about and /privacy can always be read.
 * Brief #34: an adult answer (18-24, 25+ or the old "18+") also sets data-reader="adult", so the CSS
 * shows adult text and hides teen text before the first paint (lib/audience.ts).
 */
export function ageHeadScript(): string {
  const ok = [...ALLOWED, LEGACY_ADULT];
  return `try{var k=${JSON.stringify(AGE_KEY)},m=${JSON.stringify(LEGACY_AGE_MAP)},a=localStorage.getItem(k),p=location.pathname,o=${JSON.stringify(OPEN_PATHS)};if(a&&Object.prototype.hasOwnProperty.call(m,a)){a=m[a];localStorage.setItem(k,a)}if(${JSON.stringify(ADULT_SAVES)}.indexOf(a)>=0)document.documentElement.dataset.reader="adult";if(${JSON.stringify(ok)}.indexOf(a)<0&&!o.some(function(x){return p===x||p.indexOf(x+"/")===0}))document.documentElement.dataset.age="ask"}catch(e){}`;
}

/**
 * Pages anyone can read without answering the age question: what the app is, and what it stores.
 * Every other page (all course content) stays behind it.
 */
export const OPEN_PATHS = ["/about", "/privacy"] as const;
export const isOpenPath = (p: string) => OPEN_PATHS.some((o) => p === o || p.startsWith(o + "/"));

/** Every key the app saves starts with this. "Clear my progress on this device" removes them all. */
export const APP_PREFIX = "ai-academy:";

const ALLOWED: readonly AgeRange[] = ["13-17", "18-24", "25+"];

export function isAgeRange(v: unknown): v is AgeRange {
  return typeof v === "string" && (ALLOWED as readonly string[]).includes(v);
}

export type AgeDecision = { ok: true; ageRange: AgeRange } | { ok: false; reason: "under-13" | "no-choice" };

export function checkAge(choice: string | null | undefined): AgeDecision {
  if (choice === "under-13") return { ok: false, reason: "under-13" };
  if (isAgeRange(choice)) return { ok: true, ageRange: choice };
  return { ok: false, reason: "no-choice" };
}

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** Turns any stored value into what it means now (old brackets mapped), or null for "ask". */
export function normalizeSavedAge(v: unknown): SavedAge | null {
  if (isAgeRange(v)) return v;
  if (typeof v === "string" && Object.hasOwn(LEGACY_AGE_MAP, v)) return LEGACY_AGE_MAP[v];
  if (v === LEGACY_ADULT) return LEGACY_ADULT;
  return null;
}

/** The saved age answer, or null if we should ask. Anything odd in storage counts as "ask". */
export function readSavedAge(s: StorageLike | null): SavedAge | null {
  try {
    return normalizeSavedAge(s?.getItem(AGE_KEY));
  } catch {
    return null;
  }
}

/** Rewrites an old "13-15" / "16-17" save as "13-17". Returns true if it changed something. */
export function migrateSavedAge(s: StorageLike | null): boolean {
  try {
    const v = s?.getItem(AGE_KEY);
    if (typeof v === "string" && Object.hasOwn(LEGACY_AGE_MAP, v)) {
      s?.setItem(AGE_KEY, LEGACY_AGE_MAP[v]);
      return true;
    }
  } catch {
    /* blocked storage */
  }
  return false;
}

/** Saves 13+ answers. Never writes anything for under 13 (or a missing answer). */
export function saveAge(s: StorageLike | null, choice: string): AgeDecision {
  const d = checkAge(choice);
  if (d.ok) {
    try {
      s?.setItem(AGE_KEY, d.ageRange);
    } catch {
      /* blocked storage: we'll just ask again next visit */
    }
  }
  return d;
}

export function forgetAge(s: StorageLike | null) {
  try {
    s?.removeItem(AGE_KEY);
  } catch {
    /* blocked storage */
  }
}

type ListableStorage = StorageLike & { readonly length: number; key(i: number): string | null };

/** Removes everything the app saved on this device (progress and age choice). Returns how many items. */
export function clearAppData(s: ListableStorage | null): number {
  if (!s) return 0;
  const keys: string[] = [];
  try {
    for (let i = 0; i < s.length; i++) {
      const k = s.key(i);
      if (k?.startsWith(APP_PREFIX)) keys.push(k);
    }
    keys.forEach((k) => s.removeItem(k));
  } catch {
    return 0;
  }
  return keys.length;
}

/**
 * Under 13: remove everything the app ever saved on this device (both browser stores), so
 * "we didn't save anything about you" is true even if someone used the app before (e.g. after "Change").
 */
export function forgetEverything(local: ListableStorage | null, session: ListableStorage | null): number {
  return clearAppData(local) + clearAppData(session);
}
