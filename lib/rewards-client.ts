"use client";
// Browser side of points and badges: one shared store, fed only by the learner's own actions.
import * as React from "react";
import { CLEARED_EVENT } from "./age-client";
import { LESSON_DONE_EVENT } from "./progress-client";
import { readDone } from "./progress";
import { grantUnlocks } from "./milestones";
import { REWARDS_KEY, applyStreakDay, award, backfill, idsFor, isStreakDay, localIsoDate, readRewards, saveRewards, type RewardEvent, type Rewards, type UnitLessons } from "./rewards";

/** Fired by the tester buttons and Go deeper (lessons use the lesson-done hook). */
export const REWARD_EVENT = "ai-academy:reward";
/** Fired after something new was earned. detail: { newly: string[], welcome?: true, onLoad?: true } (for the toast). */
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
/** Earned dates use the learner's own calendar day (their time zone), not UTC. */
const todayIso = () => localIsoDate();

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
    let welcome: number | null = null;
    let loadNewly: string[] = [];
    let isWelcome = false;
    if (!readRewards(s) && doneNow.length) {
      const credit = backfill(doneNow, units, todayIso());
      saveRewards(s, credit);
      loadNewly = Object.keys(credit.earned);
      isWelcome = true;
    }
    // XP milestones (QA H1 + N1, F2): on every load, store any milestone at or below the XP and any
    // title that is due, if not stored yet. Covers the first load after launch, backfilled lessons and
    // milestones added later. Stored ids are never removed.
    const saved = readRewards(s);
    if (saved) {
      const g = grantUnlocks(saved, doneNow, todayIso());
      if (g.newly.length) {
        saveRewards(s, g.rewards);
        loadNewly = [...loadNewly, ...g.newly];
      }
    }
    if (loadNewly.length) {
      notify();
      // One calm toast for what the first load gave. Sent a moment later so the toast is listening.
      // onLoad: the toast merges several unlocks from a page load into one line (QA L3).
      const detail = isWelcome ? { newly: loadNewly, welcome: true, onLoad: true } : { newly: loadNewly, onLoad: true };
      welcome = window.setTimeout(() => window.dispatchEvent(new CustomEvent(EARNED_EVENT, { detail })), 0);
    }
    const handle = (e: RewardEvent) => {
      // No rewards saved yet: first give credit for what was finished before (not this event's lesson).
      const before = e.kind === "lesson" ? readDone(s).filter((n) => n !== e.lesson) : readDone(s);
      const current = readRewards(s) ?? backfill(before, units, todayIso());
      let { rewards, newly } = award(current, idsFor(e, units, current), todayIso());
      // Day streak: real work only (a first finish, a full quiz redo, a tester run after a rule change).
      if (isStreakDay(e)) {
        const day = applyStreakDay(rewards, todayIso(), Date.now());
        rewards = day.rewards;
        newly = [...newly, ...day.newly];
      }
      // XP milestones and titles after every award (N1). Lesson-done comes from progress (F2).
      const doneList = e.kind === "lesson" ? [...new Set([...readDone(s), ...e.done])] : readDone(s);
      const unlock = grantUnlocks(rewards, doneList, todayIso());
      rewards = unlock.rewards;
      newly = [...newly, ...unlock.newly];
      if (JSON.stringify(rewards) === JSON.stringify(readRewards(s))) return;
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
      if (welcome !== null) window.clearTimeout(welcome);
      window.removeEventListener(LESSON_DONE_EVENT, onLesson);
      window.removeEventListener(REWARD_EVENT, onReward);
    };
  }, [units]);
}

// The time, for showing the day streak: updates each minute (and is null while the page is built).
const subscribeClock = (cb: () => void) => {
  const id = window.setInterval(cb, 60_000);
  return () => window.clearInterval(id);
};
const minuteNow = () => Math.floor(Date.now() / 60_000) * 60_000;
export function useNow(): number | null {
  return React.useSyncExternalStore(subscribeClock, minuteNow, () => null);
}

/**
 * Lesson end (Brief #17 step 9). The quiz fires LESSON_END_START just before it marks the lesson done
 * (so the toast stays quiet: the sheet says it all), then LESSON_END_EVENT once the rewards are saved.
 */
export const LESSON_END_START = "ai-academy:lesson-end-start";
export const LESSON_END_EVENT = "ai-academy:lesson-end";
/** Sent by the lesson-end sheet once it is really on screen. Without it, the toast says what was earned. */
export const LESSON_END_SHOWN = "ai-academy:lesson-end-shown";
