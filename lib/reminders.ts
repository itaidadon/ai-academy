// Brief #36: lesson reminders in the iPhone app. Set on the phone itself (local notifications): no server, nothing
// sent to us. Pure rules here (tested in scripts/tests/reminders.test.ts); the phone side is components/native/.
//
// - Day 2: the next day at the same time as the last visit. Day 5: 4 days after the last visit, same time.
// - Quiet hours: a time from 21:00 up to 08:00 moves to 17:00 that same day (Itai's call to change the hours).
// - Every app open, return to the app and finished lesson cancels both and sets them again from "now", so someone
//   who keeps coming back never gets one. Someone who stops gets day 2, then day 5, then nothing.
// - "Remind me tomorrow" (home page, in place of the calendar button) sets one reminder the next day. If it is
//   set, that day's day-2 reminder is skipped (one message, not two); day 5 stays.
// - Never without a saved 13+ age, never after "No thanks", never with the switch off or iPhone notifications off.
// - Tapping any reminder opens the Course page (its end has the feedback form); Home if that fails.
import { APP_PREFIX } from "./age-gate.ts";
import { tomorrowSameTime } from "./day2.ts";

export const REMINDERS_KEY = `${APP_PREFIX}reminders:v1`;

/** Fixed notification IDs, so they can always be found and cancelled. */
export const ID_TOMORROW = 1;
export const ID_DAY2 = 2;
export const ID_DAY5 = 5;
export const ALL_IDS = [ID_TOMORROW, ID_DAY2, ID_DAY5] as const;

export const QUIET_FROM = 21; // 21:00
export const QUIET_UNTIL = 8; // 08:00
export const QUIET_MOVE_TO = 17; // 17:00

/** Where a tap goes. Anything else (or a failed route) goes Home. */
export const TAP_ROUTE = "/course";
export const SAFE_ROUTES = ["/", "/course"] as const;
export const tapRoute = (extra: unknown): string => {
  const r = (extra as { route?: unknown } | null | undefined)?.route;
  return typeof r === "string" && (SAFE_ROUTES as readonly string[]).includes(r) ? r : "/";
};

export type ReminderState = {
  /** null: the card has never been answered. "yes": "Yes, remind me" was tapped. "no": "No thanks". */
  asked: "yes" | "no" | null;
  /** The "Lesson reminders" switch. */
  on: boolean;
  /** When the "Remind me tomorrow" reminder fires (ms), or null. */
  tomorrowAt: number | null;
  /** Testers' builds only: 1 and 2 minutes instead of 1 and 4 days. */
  test: boolean;
};

export const EMPTY_REMINDERS: ReminderState = { asked: null, on: false, tomorrowAt: null, test: false };

/** Anything odd in storage counts as "never asked, off". */
export function parseReminders(raw: string | null | undefined): ReminderState {
  if (!raw) return { ...EMPTY_REMINDERS };
  try {
    const v = JSON.parse(raw) as Partial<ReminderState>;
    return {
      asked: v.asked === "yes" || v.asked === "no" ? v.asked : null,
      on: v.on === true,
      tomorrowAt: typeof v.tomorrowAt === "number" && Number.isFinite(v.tomorrowAt) ? v.tomorrowAt : null,
      test: v.test === true,
    };
  } catch {
    return { ...EMPTY_REMINDERS };
  }
}

type StorageLike = Pick<Storage, "getItem" | "setItem">;
export const readReminders = (s: StorageLike | null): ReminderState => {
  try {
    return parseReminders(s?.getItem(REMINDERS_KEY));
  } catch {
    return { ...EMPTY_REMINDERS };
  }
};
export function saveReminders(s: StorageLike | null, v: ReminderState) {
  try {
    s?.setItem(REMINDERS_KEY, JSON.stringify(v));
  } catch {
    /* storage blocked */
  }
}

/** True from 21:00 up to (not including) 08:00. */
export const isQuiet = (d: Date) => d.getHours() >= QUIET_FROM || d.getHours() < QUIET_UNTIL;

/** A quiet-hours time moves to 17:00 that same day (local clock). Any other time is kept. */
export function outOfQuietHours(d: Date): Date {
  if (!isQuiet(d)) return d;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), QUIET_MOVE_TO, 0, 0, 0);
}

/** `days` days later, same time of day (local clock, so a daylight-saving change doesn't shift it). */
export function daysLaterSameTime(now: Date, days: number): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, now.getHours(), now.getMinutes(), 0, 0);
}

export const day2At = (now: Date) => outOfQuietHours(tomorrowSameTime(now));
export const day5At = (now: Date) => outOfQuietHours(daysLaterSameTime(now, 4));
export const tomorrowAt = (now: Date, test = false) => (test ? minutesLater(now, 1) : day2At(now));
const minutesLater = (now: Date, m: number) => new Date(now.getTime() + m * 60_000);

export const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export type Planned = { id: number; at: Date; kind: "day2" | "day5" | "tomorrow" };

export type Context = {
  now: Date;
  state: ReminderState;
  /** iPhone notifications allowed for the app. */
  granted: boolean;
  /** A 13+ age is saved on this device. */
  ageOk: boolean;
};

/**
 * What should be scheduled right now (after cancelling everything first). The "tomorrow" reminder is the learner's
 * own request: it stays until it fires or the switch is turned off. Day 2 and day 5 count from `now`.
 */
export function plan({ now, state, granted, ageOk }: Context): Planned[] {
  if (!granted || !ageOk) return [];
  const out: Planned[] = [];
  const t = state.tomorrowAt !== null && state.tomorrowAt > now.getTime() ? new Date(state.tomorrowAt) : null;
  if (t) out.push({ id: ID_TOMORROW, at: t, kind: "tomorrow" });
  if (state.on && state.asked !== "no") {
    const d2 = state.test ? minutesLater(now, 1) : day2At(now);
    const d5 = state.test ? minutesLater(now, 2) : day5At(now);
    if (!(t && (state.test ? true : sameDay(t, d2)))) out.push({ id: ID_DAY2, at: d2, kind: "day2" });
    out.push({ id: ID_DAY5, at: d5, kind: "day5" });
  }
  return out;
}

/** The state to keep after planning: a "tomorrow" time that has passed is dropped. */
export function tidy(state: ReminderState, now: Date): ReminderState {
  return state.tomorrowAt !== null && state.tomorrowAt <= now.getTime() ? { ...state, tomorrowAt: null } : state;
}

/** The card shows once: in the app, after lesson 1.1 is done, when nothing else is on screen, if never answered. */
export function shouldShowNudge(o: { native: boolean; firstLessonDone: boolean; blocked: boolean; ageOk: boolean; state: ReminderState }): boolean {
  return o.native && o.firstLessonDone && !o.blocked && o.ageOk && o.state.asked === null;
}

/** Permission as Capacitor reports it, boiled down. */
export type Perm = "granted" | "denied" | "ask";
export const toPerm = (display: string | undefined): Perm => (display === "granted" ? "granted" : display === "denied" ? "denied" : "ask");

/**
 * Which "no" line to show after a request: blocked before we asked (Apple won't prompt again) → go to iPhone
 * Settings; said no just now → "No problem".
 */
export function deniedLine(before: Perm): "blocked" | "noProblem" {
  return before === "denied" ? "blocked" : "noProblem";
}
