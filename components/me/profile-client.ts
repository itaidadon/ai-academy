"use client";

import * as React from "react";
import { CLEARED_EVENT } from "@/lib/age-client";
import { MOTION_KEY, PROFILE_KEY, readProfile, type Profile } from "@/lib/profile";

const EVENT = "ai-academy:profile";
function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
function subscribe(cb: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === PROFILE_KEY || e.key === MOTION_KEY) cb();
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
let cache: Profile = {};
function snapshot(): Profile {
  const raw = storage()?.getItem(PROFILE_KEY) ?? null;
  if (raw !== cacheRaw) {
    cacheRaw = raw;
    cache = readProfile(raw);
  }
  return cache;
}

/** This device's nickname and avatar ({} if none), or null while the page is built. */
export function useProfile(): Profile | null {
  return React.useSyncExternalStore(subscribe, snapshot, () => null);
}

/** Saves the profile; an empty profile removes the key. */
export function saveProfile(p: Profile) {
  try {
    const s = storage();
    if (!p.nickname && !p.avatar) s?.removeItem(PROFILE_KEY);
    else s?.setItem(PROFILE_KEY, JSON.stringify(p));
  } catch {
    /* storage blocked: nothing saved */
  }
  window.dispatchEvent(new Event(EVENT));
}

/** Reduce motion: true = saved "reduce" (html data-motion), false = follow the device. */
export function useMotionReduced(): boolean | null {
  return React.useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset.motion === "reduce",
    () => null
  );
}
export function setMotionReduced(on: boolean) {
  try {
    if (on) storage()?.setItem(MOTION_KEY, "reduce");
    else storage()?.removeItem(MOTION_KEY);
  } catch {
    /* storage blocked: still switch for this visit */
  }
  if (on) document.documentElement.dataset.motion = "reduce";
  else delete document.documentElement.dataset.motion;
  window.dispatchEvent(new Event(EVENT));
}
