// Age check shown BEFORE sign-in. Pure logic, no browser or network code, so it can be unit-tested.
// Under 13: a kind refusal, and nothing is stored anywhere (not even in this browser).

export type AgeChoice = "under-13" | "13-15" | "16-17" | "18+";
/** The only values the database accepts (profiles.age_range). */
export type AgeRange = Exclude<AgeChoice, "under-13">;

export const AGE_CHOICES: { value: AgeChoice; label: string }[] = [
  { value: "under-13", label: "Under 13" },
  { value: "13-15", label: "13 to 15" },
  { value: "16-17", label: "16 to 17" },
  { value: "18+", label: "18 or older" },
];

const ALLOWED: readonly AgeRange[] = ["13-15", "16-17", "18+"];

export function isAgeRange(v: unknown): v is AgeRange {
  return typeof v === "string" && (ALLOWED as readonly string[]).includes(v);
}

export type AgeDecision = { ok: true; ageRange: AgeRange } | { ok: false; reason: "under-13" | "no-choice" };

/** Decide what happens after the learner picks an age range. */
export function checkAge(choice: string | null | undefined): AgeDecision {
  if (choice === "under-13") return { ok: false, reason: "under-13" };
  if (isAgeRange(choice)) return { ok: true, ageRange: choice };
  return { ok: false, reason: "no-choice" };
}

/**
 * The age range has to survive the trip to Google and back, so it is kept for that one trip
 * in sessionStorage (cleared when the tab closes, and as soon as the profile is saved).
 * Under-13 is never written: this function refuses it.
 */
export const PENDING_AGE_KEY = "ai-academy:pending-age";

type SessionLike = Pick<Storage, "setItem" | "getItem" | "removeItem">;

export function rememberAgeForSignIn(store: SessionLike, choice: string): boolean {
  const d = checkAge(choice);
  if (!d.ok) return false;
  try {
    store.setItem(PENDING_AGE_KEY, d.ageRange);
    return true;
  } catch {
    return false;
  }
}

export function readPendingAge(store: SessionLike): AgeRange | null {
  try {
    const v = store.getItem(PENDING_AGE_KEY);
    return isAgeRange(v) ? v : null;
  } catch {
    return null;
  }
}

export function clearPendingAge(store: SessionLike) {
  try {
    store.removeItem(PENDING_AGE_KEY);
  } catch {
    /* blocked storage: nothing to clear */
  }
}
