"use client";
// Browser side of points and badges: one shared store, fed only by the learner's own actions.
import * as React from "react";
import { CLEARED_EVENT } from "./age-client";
import { LESSON_DONE_EVENT } from "./progress-client";
import { readDone } from "./progress";
import { REWARDS_KEY, award, backfill, idsFor, readRewards, saveRewards, type RewardEvent, type Rewards, type UnitLessons } from "./rewards";

/** Fired by the tester buttons and Go deeper (lessons use the lesson-done hook). */
export const REWARD_EVENT = "ai-academy:reward";
/** Fired after something new was earned. detail: { newly: string[] } (for the toast). */
export const EARNED_EVENT = "ai-academy:earned";

export function emitReward(e: Exclude<RewardEvent, { kind: "lesson" }>) {
  window.dispatchEvent(new CustomEvent(REWARD_EVENT, { detail: e }));
}

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
const todayIso = () => new Date().toISOString().slice(0, 10);

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === REWARDS_KEY) l();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CLEARED_EVENT, l);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CLEARED_EVENT, l);
  };
}
let cacheRaw: string | null | undefined;
let cache: Rewards = { earned: {} };
function snapshot(): Rewards {
  let raw: string | null = null;
  try {
    raw = storage()?.getItem(REWARDS_KEY) ?? null;
  } catch {
    raw = null;
  }
  if (raw !== cacheRaw) {
    cacheRaw = raw;
    cache = readRewards(storage()) ?? { earned: {} };
  }
  return cache;
}

/** Earned rewards on this device, or null while the page is being built. */
export function useRewards(): Rewards | null {
  return React.useSyncExternalStore(subscribe, snapshot, () => null);
}

/**
 * Mounted once (in the layout). Gives first-load credit for lessons finished before rewards
 * launched, then listens for the learner's own actions. Nothing else earns anything.
 */
export function useRewardsEngine(units: UnitLessons[]) {
  React.useEffect(() => {
    const s = storage();
    const doneNow = readDone(s);
    if (!readRewards(s) && doneNow.length) {
      saveRewards(s, backfill(doneNow, units, todayIso()));
      notify();
    }
    const handle = (e: RewardEvent) => {
      // No rewards saved yet: first give credit for what was finished before (not this event's lesson).
      const before = e.kind === "lesson" ? readDone(s).filter((n) => n !== e.lesson) : readDone(s);
      const current = readRewards(s) ?? backfill(before, units, todayIso());
      const { rewards, newly } = award(current, idsFor(e, units, current), todayIso());
      if (!newly.length && readRewards(s)) return;
      saveRewards(s, rewards);
      notify();
      if (newly.length) window.dispatchEvent(new CustomEvent(EARNED_EVENT, { detail: { newly } }));
    };
    const onLesson = (ev: Event) => {
      const d = (ev as CustomEvent<{ lesson: number; done: number[] }>).detail;
      handle({ kind: "lesson", lesson: d.lesson, done: d.done });
    };
    const onReward = (ev: Event) => handle((ev as CustomEvent<RewardEvent>).detail);
    window.addEventListener(LESSON_DONE_EVENT, onLesson);
    window.addEventListener(REWARD_EVENT, onReward);
    return () => {
      window.removeEventListener(LESSON_DONE_EVENT, onLesson);
      window.removeEventListener(REWARD_EVENT, onReward);
    };
  }, [units]);
}
