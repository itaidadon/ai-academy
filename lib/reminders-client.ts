"use client";
// Brief #36: the phone side of lesson reminders (rules: lib/reminders.ts, words: lib/app-strings.ts).
// Only ever called inside the iPhone app (isNativeApp()); the plugin is loaded on first use.
import * as React from "react";
import { APP_COPY } from "./app-strings";
import { readSavedAge } from "./age-gate";
import { CLEARED_EVENT } from "./age-client";
import { isNativeApp } from "./native";
import { ALL_IDS, REMINDERS_KEY, TAP_ROUTE, plan, readReminders, saveReminders, tidy, toPerm, tomorrowAt, type Perm, type ReminderState } from "./reminders";

const storage = (): Storage | null => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

// Never return a Capacitor plugin from a promise (it answers "then" too, so awaiting it breaks): wrap it.
const plugin = async () => ({ ln: (await import("@capacitor/local-notifications")).LocalNotifications });

// ---------- One shared state for the card, the Me switch and the home button

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
let cacheRaw: string | null | undefined;
let cache: ReminderState = readReminders(null);
let perm: Perm | null = null;

function snapshot(): ReminderState {
  let raw: string | null = null;
  try {
    raw = storage()?.getItem(REMINDERS_KEY) ?? null;
  } catch {
    raw = null;
  }
  if (raw !== cacheRaw) {
    cacheRaw = raw;
    cache = readReminders(storage());
  }
  return cache;
}
function subscribe(l: () => void) {
  listeners.add(l);
  window.addEventListener("storage", l);
  window.addEventListener(CLEARED_EVENT, l);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", l);
    window.removeEventListener(CLEARED_EVENT, l);
  };
}

/** The saved reminder choices, or null before the page knows. */
export function useReminderState(): ReminderState | null {
  return React.useSyncExternalStore(subscribe, snapshot, () => null);
}
/** iPhone permission, or null until it has been checked. */
export function usePerm(): Perm | null {
  return React.useSyncExternalStore(subscribe, () => perm, () => null);
}

function save(next: ReminderState) {
  saveReminders(storage(), next);
  notify();
}

// ---------- Permission

export async function checkPerm(): Promise<Perm> {
  if (!isNativeApp()) return "ask";
  try {
    const { ln } = await plugin();
    const r = await ln.checkPermissions();
    perm = toPerm(r.display);
  } catch {
    perm = "ask";
  }
  notify();
  return perm;
}

/** Shows Apple's prompt if it still can. Returns the permission before and after. */
export async function askPerm(): Promise<{ before: Perm; after: Perm }> {
  const before = await checkPerm();
  if (before !== "ask") return { before, after: before };
  try {
    const { ln } = await plugin();
    const r = await ln.requestPermissions();
    perm = toPerm(r.display);
  } catch {
    perm = "denied";
  }
  notify();
  return { before, after: perm };
}

// ---------- Scheduling

let queue: Promise<unknown> = Promise.resolve();

/** Cancel every reminder, then set what the rules say from "now". Runs one at a time. */
export function reschedule(now = new Date()): Promise<unknown> {
  queue = queue.then(() => doReschedule(now)).catch(() => {});
  return queue;
}

async function doReschedule(now: Date) {
  if (!isNativeApp()) return;
  const { ln } = await plugin();
  const granted = (await checkPerm()) === "granted";
  const saved = readReminders(storage());
  const state = tidy(saved, now);
  if (state.tomorrowAt !== saved.tomorrowAt) save(state);
  await ln.cancel({ notifications: ALL_IDS.map((id) => ({ id })) });
  const todo = plan({ now, state, granted, ageOk: readSavedAge(storage()) !== null });
  if (!todo.length) return;
  await ln.schedule({
    notifications: todo.map((p) => {
      const c = p.kind === "day2" ? APP_COPY.day2 : p.kind === "day5" ? APP_COPY.day5 : APP_COPY.tomorrow;
      return { id: p.id, title: c.title, body: c.body, schedule: { at: p.at, allowWhileIdle: true }, extra: { route: TAP_ROUTE } };
    }),
  });
}

/** "Clear my progress" or an under-13 answer: no reminder may stay behind. */
export async function cancelAll() {
  if (!isNativeApp()) return;
  try {
    await (await plugin()).ln.cancel({ notifications: ALL_IDS.map((id) => ({ id })) });
  } catch {
    /* nothing scheduled */
  }
  notify();
}

// ---------- What the buttons do. Each returns the line to show (or null).

export type Line = keyof typeof LINES | null;
export const LINES = {
  noProblem: APP_COPY.noProblem,
  blocked: APP_COPY.blockedInIphoneSettings,
  turnedOff: APP_COPY.turnedOff,
  tomorrowDone: APP_COPY.tomorrow.done,
} as const;

/** The card's "Yes, remind me". */
export async function nudgeYes(): Promise<Line> {
  const { before, after } = await askPerm();
  const cur = readReminders(storage());
  if (after === "granted") {
    save({ ...cur, asked: "yes", on: true });
    await reschedule();
    return null;
  }
  save({ ...cur, asked: "yes", on: false });
  return before === "denied" ? "blocked" : "noProblem";
}

/** The card's "No thanks". */
export function nudgeNo(): Line {
  save({ ...readReminders(storage()), asked: "no", on: false });
  return "noProblem";
}

/** The Me page switch. */
export async function setRemindersOn(on: boolean): Promise<Line> {
  const cur = readReminders(storage());
  if (!on) {
    save({ ...cur, on: false, tomorrowAt: null, asked: cur.asked ?? "no" });
    await reschedule();
    return "turnedOff";
  }
  const { after } = await askPerm();
  if (after !== "granted") {
    // Apple won't turn notifications on for us: say where to do it.
    save({ ...cur, on: false, asked: cur.asked ?? "yes" });
    return "blocked";
  }
  save({ ...cur, on: true, asked: "yes" });
  await reschedule();
  return null;
}

/** The home page's "Remind me tomorrow": one reminder, the next day. */
export async function remindTomorrow(now = new Date()): Promise<Line> {
  const { before, after } = await askPerm();
  if (after !== "granted") return before === "denied" ? "blocked" : "noProblem";
  const cur = readReminders(storage());
  save({ ...cur, tomorrowAt: tomorrowAt(now, cur.test).getTime() });
  await reschedule(now);
  return "tomorrowDone";
}

/** Testers' builds: 1 and 2 minutes instead of 1 and 4 days. */
export async function setTestMode(test: boolean) {
  save({ ...readReminders(storage()), test });
  await reschedule();
}
