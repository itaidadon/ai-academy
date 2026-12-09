// Brief #35 "day-2 return" (Itai, Dec 8): reasons to come back, with no pressure. Pure, so it can be tested.
// - "Up next": one line on the lesson-end sheet about the next lesson (the text lives in each lesson's
//   front matter as `upNext`). After the beta, a line that points into a premium unit is hidden from
//   learners who can't open it, so it never works as a sales line.
// - Home-screen tip: shown once, after lesson 1.1, on iPhone or Android only, never inside an installed app.
// - Calendar reminder: a .ics file built on the device (nothing is sent to us). One event, tomorrow, 10 minutes,
//   no repeat.
import { APP_PREFIX } from "./age-gate.ts";

// ---------- Up next

/** In the beta every premium unit is open to everyone. Set to false when premium needs a subscription. */
export const PREMIUM_OPEN_IN_BETA = true;

type CourseLesson = { order: number; seq?: number; draft: boolean; premium: boolean; upNext: string };

/** The line for this lesson's end sheet, and whether the lesson it points to is premium (null: no line). */
export function upNextFor(order: number, lessons: readonly CourseLesson[]): { text: string; targetPremium: boolean } | null {
  const here = lessons.find((l) => l.order === order);
  if (!here || here.draft || !here.upNext || here.seq === undefined) return null;
  const next = lessons.find((l) => !l.draft && l.seq === here.seq! + 1);
  return { text: here.upNext, targetPremium: !!next?.premium };
}

/** Itai's rule: hide a line that points into a premium unit the learner can't open. In the beta, everything shows. */
export function showUpNext(targetPremium: boolean, access: { premiumOpen: boolean; hasPremium: boolean }): boolean {
  return !targetPremium || access.premiumOpen || access.hasPremium;
}

/** What the app knows today: premium is open in the beta, and there are no subscriptions yet. */
export const currentAccess = () => ({ premiumOpen: PREMIUM_OPEN_IN_BETA, hasPremium: false });

// ---------- Home-screen tip

export const HOME_TIP_KEY = `${APP_PREFIX}home-tip:v1`;
export type TipPlatform = "iphone" | "android";
export type TipSaved = "shown" | "got-it" | "not-now";

/**
 * iPhone or Android phone/tablet, or null (desktop, or already running as an installed app).
 * iPads report a Mac browser but have touch: they count as iPhone (same Safari steps).
 */
export function tipPlatform(ua: string, maxTouchPoints: number, standalone: boolean): TipPlatform | null {
  if (standalone) return null;
  if (/Android/i.test(ua)) return "android";
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && maxTouchPoints > 1)) return "iphone";
  return null;
}

/** Shown once: on a phone, after lesson 1.1 is done, if it has never been shown on this device. */
export function shouldShowTip(platform: TipPlatform | null, firstLessonDone: boolean, saved: string | null): boolean {
  return platform !== null && firstLessonDone && saved === null;
}

/**
 * iPhone: iOS 26 adds sites as a web app by default ("Open as Web App" on), and a web app keeps its own storage,
 * so progress would not carry over. Step 3 (turn that switch off) is only shown once it's confirmed on a real
 * iPhone; until then the fallback body (no progress claim) and two steps (Brief #35, Writer + QA M2).
 */
export const IPHONE_SWITCH_CONFIRMED = false;

export function tipCopy(platform: TipPlatform, name: string, iphoneSwitchConfirmed = IPHONE_SWITCH_CONFIRMED) {
  const title = `Open ${name} in one tap`;
  if (platform === "android")
    return {
      title,
      body: `Add ${name} to your home screen. It opens in this same browser, so your progress is still there.`,
      heading: "Android (Chrome)",
      steps: ["Tap the **⋮** menu, top right.", "Tap **Add to Home screen**, then **Install** (or **Create shortcut**), then **Add**."],
    };
  const steps = [
    "Tap **⋯** next to the address bar, then **Share**. (On older iPhones, tap the **Share** button: the square with an arrow.)",
    "Tap **Add to Home Screen**. You may need to scroll down.",
  ];
  return iphoneSwitchConfirmed
    ? {
        title,
        body: `Add ${name} to your home screen. It opens in this same browser, so your progress is still there.`,
        heading: "iPhone (Safari)",
        steps: [...steps, "Turn off **Open as Web App**, then tap **Add**. This keeps your progress, because it opens in Safari."],
      }
    : { title, body: `Add ${name} to your home screen. It opens like an app.`, heading: "iPhone (Safari)", steps };
}

// ---------- Calendar reminder (.ics, built in the browser)

export const CALENDAR_MINUTES = 10;

/** Tomorrow, same time of day (local clock, so it stays right across a daylight-saving change), to the minute. */
export function tomorrowSameTime(now: Date): Date {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, now.getHours(), now.getMinutes(), 0, 0);
  return d;
}

const utc = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""); // 20261209T170500Z
/** RFC 5545 TEXT: backslash, semicolon, comma and newlines are escaped. */
export const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
/** RFC 5545: lines over 75 octets fold with CRLF + one space. */
function fold(line: string): string {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const out: string[] = [];
  let cur = "";
  let len = 0;
  for (const ch of line) {
    const n = new TextEncoder().encode(ch).length;
    if (len + n > (out.length ? 74 : 75)) {
      out.push(cur);
      cur = "";
      len = 0;
    }
    cur += ch;
    len += n;
  }
  out.push(cur);
  return out.join("\r\n ");
}

export function calendarText(name: string, siteUrl: string) {
  return {
    title: `${name}: ${CALENDAR_MINUTES} minutes`,
    description: `One short lesson on how AI works. Open ${siteUrl}\n\nUse the same browser as last time to keep your progress.\n\nYou can move or delete this event any time.`,
    fileName: `${name.toLowerCase()}-${CALENDAR_MINUTES}-minutes.ics`,
  };
}

/** One event, tomorrow at the same time, 10 minutes long. No RRULE: it does not repeat (Itai's decision). */
export function buildIcs(now: Date, name: string, siteUrl: string, uid: string): string {
  const start = tomorrowSameTime(now);
  const end = new Date(start.getTime() + CALENDAR_MINUTES * 60_000);
  const t = calendarText(name, siteUrl);
  const host = new URL(siteUrl).hostname;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${name}//Reminder//EN`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}@${host}`,
    `DTSTAMP:${utc(now)}`,
    `DTSTART:${utc(start)}`,
    `DTEND:${utc(end)}`,
    `SUMMARY:${esc(t.title)}`,
    `DESCRIPTION:${esc(t.description)}`,
    `URL:${siteUrl}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}
