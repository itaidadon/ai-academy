"use client";
// Browser side of lesson progress: one shared list of done lessons that every component can follow.
import * as React from "react";
import { CLEARED_EVENT } from "./age-client";
import { LESSONS_DONE_KEY, markDone, projectStatus, readDone, type ProjectStatus } from "./progress";

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function subscribe(l: () => void) {
  listeners.add(l);
  // Another tab changed or cleared it.
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key?.startsWith("ai-academy:")) l();
  };
  window.addEventListener("storage", onStorage);
  // "Clear my progress on this device" or an under-13 answer.
  window.addEventListener(CLEARED_EVENT, l);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CLEARED_EVENT, l);
  };
}

// useSyncExternalStore needs the same array back while nothing changed.
let cacheRaw: string | null | undefined;
let cache: number[] = [];
function snapshot(): number[] {
  let raw: string | null = null;
  try {
    raw = storage()?.getItem(LESSONS_DONE_KEY) ?? null;
  } catch {
    raw = null;
  }
  if (raw !== cacheRaw) {
    cacheRaw = raw;
    cache = readDone(storage());
  }
  return cache;
}

/** Done lesson numbers, or null before the page knows (server render / first paint). */
export function useDoneLessons(): number[] | null {
  return React.useSyncExternalStore(subscribe, snapshot, () => null);
}

/**
 * Hook for points and badges (not built yet; waiting for the Architect's plan and Itai's OK):
 * fired on window each time a lesson is newly finished on this device. detail: { lesson, done }
 * (running id, and every finished id). Anything that adds points or badges later listens to this.
 */
export const LESSON_DONE_EVENT = "ai-academy:lesson-done";

/** Was this lesson already finished when the page first read it? Read once; later changes don't flip it. */
export function useDoneAtLoad(lesson: number | undefined): boolean | null {
  const [box] = React.useState<{ v: boolean | null }>(() => ({ v: null }));
  return React.useSyncExternalStore(
    noSubscribe,
    () => (box.v ??= lesson !== undefined && readDone(storage()).includes(lesson)),
    () => null
  );
}
const noSubscribe = () => () => {};

export function markLessonDone(lesson: number) {
  const before = readDone(storage());
  const done = markDone(storage(), lesson);
  notify();
  if (!before.includes(lesson)) window.dispatchEvent(new CustomEvent(LESSON_DONE_EVENT, { detail: { lesson, done } }));
}

/** Status of a project from its saved work on this device, or null before the page knows. */
export function useProjectStatus(key: string, doneCount: number): ProjectStatus | null {
  return React.useSyncExternalStore(
    subscribe,
    () => {
      try {
        return projectStatus(storage()?.getItem(key) ?? null, doneCount);
      } catch {
        return "not started";
      }
    },
    () => null
  );
}
