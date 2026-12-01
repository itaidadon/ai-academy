"use client";
// Learner's work on the Scam Rule Tester, saved in this browser only (localStorage).
// Nothing is sent anywhere. Shared by the step buttons and the tester via useSyncExternalStore.
import * as React from "react";
import { CLEARED_EVENT } from "./age-client";
import { P1_KEY } from "./progress";

export type ScamState = {
  rulesText: string;
  examplesText: string;
  blockAt: number;
  /** Rules + block-at used for the last "Run on training messages". */
  lastRun: { rulesText: string; blockAt: number } | null;
  /** Rules + block-at used for the last "Run final test". */
  final: { rulesText: string; blockAt: number } | null;
  finalRuns: number;
  /** Examples text the learned model was trained with (null = not learned yet). */
  learnedFrom: string | null;
  checklist: boolean[];
  tab: string;
  tryText: string;
};

const KEY = P1_KEY;
const listeners = new Set<() => void>();
let state: ScamState | null = null;
let defaults: ScamState | null = null;

export function makeDefaults(blockAt: number, doneCount: number): ScamState {
  return { rulesText: "", examplesText: "", blockAt, lastRun: null, final: null, finalRuns: 0, learnedFrom: null, checklist: Array(doneCount).fill(false), tab: "messages", tryText: "" };
}

function load(d: ScamState): ScamState {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) return { ...d, ...JSON.parse(raw) };
  } catch {
    /* private mode or bad data: start fresh */
  }
  return d;
}

export function setScam(patch: Partial<ScamState> | ((s: ScamState) => Partial<ScamState>)) {
  if (!state) return;
  state = { ...state, ...(typeof patch === "function" ? patch(state) : patch) };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked: keep working in memory */
  }
  listeners.forEach((l) => l());
}

export function resetScam() {
  if (!defaults) return;
  try {
    window.localStorage.removeItem(KEY);
  } catch {}
  state = defaults;
  listeners.forEach((l) => l());
}

/** Current state, loading it from this browser the first time. */
function current(d: ScamState): ScamState {
  defaults ??= d;
  state ??= load(d);
  return state;
}

export function useScam(d: ScamState): ScamState {
  const subscribe = React.useCallback((l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
  }, []);
  const get = React.useCallback(() => current(d), [d]);
  const getServer = React.useCallback(() => d, [d]);
  return React.useSyncExternalStore(subscribe, get, getServer);
}

// "Clear my progress on this device" (privacy page): forget the in-memory copy too.
if (typeof window !== "undefined") {
  window.addEventListener(CLEARED_EVENT, () => {
    if (!defaults) return;
    state = defaults;
    listeners.forEach((l) => l());
  });
}
