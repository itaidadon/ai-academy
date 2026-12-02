// Age check on first visit. Pure logic (storage is passed in), so it can be unit-tested.
// - Under 13: a kind refusal, and nothing is stored anywhere.
// - 13 and older: the age range is saved in this browser only, so we don't ask again.

export type AgeChoice = "under-13" | "13-15" | "16-17" | "18+";
export type AgeRange = Exclude<AgeChoice, "under-13">;

export const AGE_CHOICES: { value: AgeChoice; label: string }[] = [
  { value: "under-13", label: "Under 13" },
  { value: "13-15", label: "13 to 15" },
  { value: "16-17", label: "16 to 17" },
  { value: "18+", label: "18 or older" },
];

export const AGE_LABEL: Record<AgeRange, string> = { "13-15": "13 to 15", "16-17": "16 to 17", "18+": "18 or older" };

/** Saved in localStorage (this device only). */
export const AGE_KEY = "ai-academy:age-range:v1";
/**
 * Pages anyone can read without answering the age question: what the app is, and what it stores.
 * Every other page (all course content) stays behind it.
 */
export const OPEN_PATHS = ["/about", "/privacy"] as const;
export const isOpenPath = (p: string) => OPEN_PATHS.some((o) => p === o || p.startsWith(o + "/"));

/** Every key the app saves starts with this. "Clear my progress on this device" removes them all. */
export const APP_PREFIX = "ai-academy:";

const ALLOWED: readonly AgeRange[] = ["13-15", "16-17", "18+"];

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

/** The saved age range, or null if we should ask. Anything odd in storage counts as "ask". */
export function readSavedAge(s: StorageLike | null): AgeRange | null {
  try {
    const v = s?.getItem(AGE_KEY);
    return isAgeRange(v) ? v : null;
  } catch {
    return null;
  }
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
