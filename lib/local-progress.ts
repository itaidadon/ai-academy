// Progress saved in this browser (localStorage). Works with or without an account.
// - Lessons: { completed: true, completedAt } once every quiz question is right.
// - Project 1: the Scam Rule Tester's own saved work (its existing key, so nothing is lost).
// Every change is time-stamped so the account sync can pick the newest copy.
// Storage is passed in (window.localStorage in the app, a fake in tests).
import type { ProgressItem } from "./progress-sync";

export const INDEX_KEY = "ai-academy:progress:v1";
/** The Scam Rule Tester's existing key (lib/scam-store.ts reads and writes it). */
export const SCAM_KEY = "ai-academy:p1-scam-tester:v1";
/** Projects whose saved work lives under their own key. */
export const PROJECT_KEYS: Record<string, string> = { "p1-scam-message-detector": SCAM_KEY };
/** Work saved before change times were kept counts as the oldest possible copy. */
export const UNKNOWN_TIME = new Date(0).toISOString();

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;
type Entry = { updatedAt: string; data?: unknown };
type Index = Record<string, Entry>;

const isPlainObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function readIndex(s: StorageLike): Index {
  try {
    const v = JSON.parse(s.getItem(INDEX_KEY) ?? "{}");
    return isPlainObject(v) ? (v as Index) : {};
  } catch {
    return {};
  }
}

function writeIndex(s: StorageLike, idx: Index) {
  try {
    s.setItem(INDEX_KEY, JSON.stringify(idx));
  } catch {
    /* storage full or blocked: keep working */
  }
}

/** Everything this browser holds, as sync items. */
export function readLocalItems(s: StorageLike): ProgressItem[] {
  const idx = readIndex(s);
  const out: ProgressItem[] = [];
  for (const [k, e] of Object.entries(idx)) {
    if (!k.startsWith("lesson:") || !isPlainObject(e) || !isPlainObject(e.data)) continue;
    out.push({ type: "lesson", slug: k.slice(7), data: e.data, updatedAt: typeof e.updatedAt === "string" ? e.updatedAt : UNKNOWN_TIME });
  }
  for (const [slug, key] of Object.entries(PROJECT_KEYS)) {
    let data: unknown = null;
    try {
      data = JSON.parse(s.getItem(key) ?? "null");
    } catch {
      data = null;
    }
    if (!isPlainObject(data)) continue;
    const stamp = idx[`project:${slug}`]?.updatedAt;
    out.push({ type: "project", slug, data, updatedAt: typeof stamp === "string" ? stamp : UNKNOWN_TIME });
  }
  return out;
}

/** Save items that came from the account. Unknown projects and malformed data are skipped. */
export function applyLocalItems(s: StorageLike, items: ProgressItem[]): ProgressItem[] {
  const idx = readIndex(s);
  const applied: ProgressItem[] = [];
  for (const i of items) {
    if (!isPlainObject(i.data)) continue;
    if (i.type === "lesson") {
      idx[`lesson:${i.slug}`] = { updatedAt: i.updatedAt, data: i.data };
      applied.push(i);
    } else if (i.type === "project" && PROJECT_KEYS[i.slug]) {
      try {
        s.setItem(PROJECT_KEYS[i.slug], JSON.stringify(i.data));
      } catch {
        continue;
      }
      idx[`project:${i.slug}`] = { updatedAt: i.updatedAt };
      applied.push(i);
    }
  }
  writeIndex(s, idx);
  return applied;
}

/** Stamp a change made in this browser. */
export function stampLocal(s: StorageLike, type: "lesson" | "project", slug: string, data?: unknown, now = new Date()) {
  const idx = readIndex(s);
  idx[`${type}:${slug}`] = type === "lesson" ? { updatedAt: now.toISOString(), data } : { updatedAt: now.toISOString() };
  writeIndex(s, idx);
}

export function isLessonDone(s: StorageLike, slug: string): boolean {
  const d = readIndex(s)[`lesson:${slug}`]?.data;
  return isPlainObject(d) && d.completed === true;
}

/** Remove all saved progress from this browser (used after "Delete my account"). */
export function clearLocalProgress(s: StorageLike) {
  for (const key of [INDEX_KEY, ...Object.values(PROJECT_KEYS)]) {
    try {
      s.removeItem(key);
    } catch {
      /* blocked storage */
    }
  }
}
