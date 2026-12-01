"use client";
// Browser side of saved progress: stamps changes, tells the account sync about them,
// and lets stores reload when newer progress arrives from the account.
import * as React from "react";
import { applyLocalItems, clearLocalProgress, isLessonDone, readLocalItems, stampLocal } from "./local-progress";
import type { ProgressItem } from "./progress-sync";

const changeListeners = new Set<() => void>();
const appliedListeners = new Set<() => void>();

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

/** Fired whenever this browser's progress changes (used by the account sync). */
export function onLocalChange(fn: () => void) {
  changeListeners.add(fn);
  return () => void changeListeners.delete(fn);
}

/** Fired after progress from the account (or a clear) replaced what this browser had. */
export function onLocalReplaced(fn: () => void) {
  appliedListeners.add(fn);
  return () => void appliedListeners.delete(fn);
}

export function noteChange(type: "lesson" | "project", slug: string, data?: unknown) {
  const s = storage();
  if (!s) return;
  stampLocal(s, type, slug, data);
  changeListeners.forEach((l) => l());
  if (type === "lesson") appliedListeners.forEach((l) => l());
}

export function markLessonComplete(slug: string) {
  const s = storage();
  if (!s || isLessonDone(s, slug)) return;
  noteChange("lesson", slug, { completed: true, completedAt: new Date().toISOString() });
}

export function readAllLocal(): ProgressItem[] {
  const s = storage();
  return s ? readLocalItems(s) : [];
}

export function applyFromAccount(items: ProgressItem[]) {
  const s = storage();
  if (!s) return;
  applyLocalItems(s, items);
  appliedListeners.forEach((l) => l());
}

export function clearAllLocal() {
  const s = storage();
  if (s) clearLocalProgress(s);
  appliedListeners.forEach((l) => l());
}

/** True once this browser has the lesson marked complete. Always false while pre-rendering. */
export function useLessonDone(slug: string): boolean {
  return React.useSyncExternalStore(
    onLocalReplaced,
    () => {
      const s = storage();
      return s ? isLessonDone(s, slug) : false;
    },
    () => false
  );
}
