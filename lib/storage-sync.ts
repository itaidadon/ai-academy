// Brief #36: in the iPhone app the main copy of progress lives in Capacitor Preferences (iOS UserDefaults), because
// iOS may clear a web view's localStorage when the phone is low on space. localStorage is kept in step, so the
// 19 places that read it straight away (progress, XP, streak, age, theme, ...) keep working unchanged.
//
// - At start: every saved key from Preferences is copied into localStorage (Preferences wins). A key only in
//   localStorage is copied up to Preferences. If localStorage had to change, the page reloads once, so every
//   reader (and the <head> scripts for theme and age) starts from the restored data.
// - On every change: localStorage.setItem / removeItem / clear of an "ai-academy:" key is copied to Preferences.
// - When the app goes to the background: Preferences is made an exact copy of localStorage's app keys.
// Key names are unchanged ("ai-academy:..."). Only app keys are touched. Pure rules here (scripts/tests/storage-sync.test.ts);
// the phone side is components/native/native-host.tsx.
import { APP_PREFIX } from "./age-gate.ts";

export type KV = Record<string, string>;

export const isAppKey = (k: string | null | undefined): k is string => typeof k === "string" && k.startsWith(APP_PREFIX);

/** The app's keys in a Storage (localStorage). */
export function appEntries(s: Pick<Storage, "length" | "key" | "getItem"> | null): KV {
  const out: KV = {};
  if (!s) return out;
  try {
    for (let i = 0; i < s.length; i++) {
      const k = s.key(i);
      if (!isAppKey(k)) continue;
      const v = s.getItem(k);
      if (v !== null) out[k] = v;
    }
  } catch {
    /* storage blocked */
  }
  return out;
}

export type RestorePlan = {
  /** Set these in localStorage (from Preferences). */
  toLocal: KV;
  /** Set these in Preferences (only in localStorage so far). */
  toPrefs: KV;
  /** localStorage changed: reload once so every reader starts from it. */
  reload: boolean;
};

/** At start. Preferences is the main copy: where both have a key and differ, Preferences wins. */
export function planRestore(prefs: KV, local: KV): RestorePlan {
  const toLocal: KV = {};
  const toPrefs: KV = {};
  for (const [k, v] of Object.entries(prefs)) if (isAppKey(k) && local[k] !== v) toLocal[k] = v;
  for (const [k, v] of Object.entries(local)) if (isAppKey(k) && !(k in prefs)) toPrefs[k] = v;
  return { toLocal, toPrefs, reload: Object.keys(toLocal).length > 0 };
}

export type FlushPlan = { set: KV; remove: string[] };

/** Going to the background: make Preferences an exact copy of localStorage's app keys (only what differs). */
export function planFlush(local: KV, prefs: KV): FlushPlan {
  const set: KV = {};
  for (const [k, v] of Object.entries(local)) if (isAppKey(k) && prefs[k] !== v) set[k] = v;
  const remove = Object.keys(prefs).filter((k) => isAppKey(k) && !(k in local));
  return { set, remove };
}

/**
 * One reload at most per launch: if the reload didn't settle it (e.g. storage is blocked), carry on with what
 * there is rather than reload again and again.
 */
export const RELOADED_FLAG = "glimzu-app:restored";
export function mayReload(session: Pick<Storage, "getItem"> | null): boolean {
  if (!session) return false;
  try {
    return session.getItem(RELOADED_FLAG) !== "1";
  } catch {
    return false;
  }
}
