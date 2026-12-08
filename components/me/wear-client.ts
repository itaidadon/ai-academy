"use client";

import * as React from "react";
import { CLEARED_EVENT } from "@/lib/age-client";
import { WEAR_KEY, readWear, type Wear } from "@/lib/milestones";

// The extras and title the learner chose to wear (Brief #28). This device only, under the app prefix,
// so "Clear my progress" and the under-13 answer remove it with everything else.
const EVENT = "ai-academy:wear";
function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
function subscribe(cb: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === WEAR_KEY) cb();
  };
  window.addEventListener(EVENT, cb);
  window.addEventListener(CLEARED_EVENT, cb);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener(CLEARED_EVENT, cb);
    window.removeEventListener("storage", onStorage);
  };
}
let cacheRaw: string | null | undefined;
let cache: Wear = {};
function snapshot(): Wear {
  let raw: string | null = null;
  try {
    raw = storage()?.getItem(WEAR_KEY) ?? null;
  } catch {
    raw = null;
  }
  if (raw !== cacheRaw) {
    cacheRaw = raw;
    cache = readWear(raw);
  }
  return cache;
}

/** What the learner chose to wear ({} if nothing), or null while the page is built. */
export function useWear(): Wear | null {
  return React.useSyncExternalStore(subscribe, snapshot, () => null);
}

/** The latest saved choices, read fresh (so a change in another tab is never undone). */
export const readCurrentWear = (): Wear => {
  try {
    return readWear(storage()?.getItem(WEAR_KEY) ?? null);
  } catch {
    return {};
  }
};

/** Saves the choices; nothing worn removes the key. */
export function saveWear(w: Wear) {
  try {
    const s = storage();
    if (!w.ring && !w.dots && !w.pin && !w.spark && !w.title) s?.removeItem(WEAR_KEY);
    else s?.setItem(WEAR_KEY, JSON.stringify(w));
  } catch {
    /* storage blocked: nothing saved */
  }
  window.dispatchEvent(new Event(EVENT));
}
