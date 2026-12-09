"use client";
// Browser side of the age check: one shared value that every component can follow.
import * as React from "react";
import { AGE_KEY, clearAppData, forgetAge, forgetEverything, readSavedAge, saveAge, type AgeDecision, type SavedAge } from "./age-gate";
import { entryView, hasOtherAppData, type EntryView } from "./onboarding";
import { audienceOf } from "./audience";

export type AgeStatus = "unknown" | "ask" | SavedAge;

/** Fired on window after "Clear my progress on this device", so in-memory stores (e.g. project 1) reload. */
export const CLEARED_EVENT = "ai-academy:cleared";

/** Saved view settings applied in <head> (unit list, theme, motion) go back to the device defaults at once. */
function dropDeviceViewSettings() {
  const d = document.documentElement.dataset;
  delete d.courseNav;
  delete d.theme;
  delete d.motion;
}

/**
 * Keeps <html data-reader="adult"> in step with the saved age (Brief #34), so audience text switches
 * at once after "Change" on Me, "Clear my progress" or another tab. The first value is set in <head>.
 */
function applyReader() {
  try {
    const d = document.documentElement.dataset;
    if (audienceOf(readSavedAge(storage())) === "adult") d.reader = "adult";
    else delete d.reader;
  } catch {
    /* no document */
  }
}

const listeners = new Set<() => void>();
const notify = () => {
  applyReader();
  listeners.forEach((l) => l());
};

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function sessionStore(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function subscribe(l: () => void) {
  listeners.add(l);
  // Another tab changed or cleared it.
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === AGE_KEY) {
      applyReader();
      l();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

// In memory only (this tab, this visit): "Change" was pressed, or "Replay intro" is running.
let changing = false;
let replaying = false;

/** What shows before the page: nothing, the intro, or the age question (see lib/onboarding.ts). */
export function useEntryView(pathname: string): EntryView {
  return React.useSyncExternalStore(
    subscribe,
    () => {
      const s = storage();
      return entryView({ age: readSavedAge(s), hasOtherData: hasOtherAppData(s), changing, replaying, pathname });
    },
    () => "unknown" as const
  );
}

/** True while "Replay intro" is running (this tab only). */
export function useReplaying(): boolean {
  return React.useSyncExternalStore(subscribe, () => replaying, () => false);
}

/** "Replay intro" on Me: the intro shows again. Progress stays as it is. */
export function startReplay() {
  replaying = true;
  notify();
}
export function endReplay() {
  if (!replaying) return;
  replaying = false;
  notify();
}

export function useAgeStatus(): AgeStatus {
  return React.useSyncExternalStore(
    subscribe,
    () => readSavedAge(storage()) ?? "ask",
    () => "unknown"
  );
}

/** Saves a 13+ answer. Under 13 stores nothing, and wipes anything the app saved here before. */
export function answerAge(choice: string): AgeDecision {
  const d = saveAge(storage(), choice);
  if (d.ok) {
    changing = false;
    notify();
  }
  else if (d.reason === "under-13") {
    forgetEverything(storage(), sessionStore());
    dropDeviceViewSettings();
    window.dispatchEvent(new Event(CLEARED_EVENT)); // in-memory project work goes too
    notify();
  }
  return d;
}

export function changeAge() {
  changing = true;
  forgetAge(storage());
  notify();
}

export function clearThisDevice(): number {
  const n = clearAppData(storage());
  dropDeviceViewSettings();
  window.dispatchEvent(new Event(CLEARED_EVENT));
  notify();
  return n;
}
