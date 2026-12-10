// Every word the iPhone app adds (Brief #36), in ONE place, so the Writer's text is easy to change.
// Source: the Writer's draft claude/writing/app-notifications.md (Dec 9). Picks 2A (day 2) and 5A (day 5); 2B and 5B
// are not used. Fix round (QA #36 M3): the Writer's claude/writing/app-copy-fixes.md §1–5 and its "Also found" list.
// DRAFT: Itai has not approved it yet. The product name always comes from PRODUCT_NAME.
// Words the app shows in place of the website's on shared pages are in APP_PAGE_TEXT below; the pages show them only
// inside the app (components/native/app-text.tsx). The website's own words stay in the page files, unchanged.
import { PRODUCT_NAME } from "./brand.ts";

const N = PRODUCT_NAME;

export const APP_COPY = {
  /** §1: the "Want a nudge?" card after lesson 1.1's end sheet. Apple's prompt shows only after the main button. */
  nudge: {
    title: "Want a nudge?",
    // Writer §1. "any time" cut, as the Writer allowed, so it fits 3 lines on a 390 px phone (QA #36 L9).
    body: "Get up to 2 reminders for a short lesson. They're set on this phone, and nothing is sent to us. Turn them off on the Me page.",
    yes: "Yes, remind me",
    no: "No thanks",
    /** Writer §5: closes the card after the "No problem" or iPhone Settings line. */
    close: "Got it",
  },

  /** §2: the two reminders. Titles ≤ 40, bodies ≤ 110 characters (checked in scripts/tests/reminders.test.ts). */
  day2: {
    title: `How's ${N} going?`,
    body: "Up for a short lesson? And if anything was confusing, boring or broken, tell us at the end of the Course page.",
  },
  day5: {
    title: "One thing you'd change?",
    body: "How far did you get, and what would you change? Tell us at the end of the Course page. Or try a short lesson.",
  },

  /** §3: after "No thanks" / "Don't Allow", after turning reminders off, and when iPhone has notifications off. */
  noProblem: `No problem. ${N} is here whenever you want it.`,
  turnedOff: "Reminders are off. You can turn them back on here any time.",
  blockedInIphoneSettings: `To get reminders later, turn on notifications for ${N} in your iPhone Settings.`,

  /** §4: "Remind me tomorrow" (in place of the calendar button, in the app only) and the reminder it sets. */
  tomorrow: {
    button: "Remind me tomorrow",
    helper: "One reminder tomorrow, set on this phone. Nothing is sent to us.",
    done: "Done. We'll remind you tomorrow.",
    title: "Time for a short lesson?",
    body: "Here's the reminder you asked for. Pick up where you left off.",
  },

  /** §5: the switch in the app's settings (the Me page). */
  settings: {
    /** Writer §5: kept (final). It is also the test-mode tap target ("tap Reminders 7 times"). */
    heading: "Reminders",
    label: "Lesson reminders",
    helper: "Up to 2 reminders, 1 and 4 days after your last visit. Set on this phone. Nothing is sent to us.",
    helperBlocked: `Notifications for ${N} are off in iPhone Settings.`,
    /** Writer §5: the hidden test-mode line (7 taps on the heading). */
    testMode: "Test mode is on. With reminders on, they come 1 and 2 minutes from now. Opening the app starts the clock again. Tap Reminders 7 times to turn it off.",
  },
} as const;

/**
 * Fix round (QA #36 M3): the app's words on pages the website shares, from the Writer's app-copy-fixes.md §2–4 and
 * "Also found". Each `web` is the website's current text, character for character (the pages keep it as it is);
 * `app` is what the app shows instead. Tested in scripts/tests/reminders.test.ts.
 */
export const APP_PAGE_TEXT = {
  // §2 Home (app/page.tsx)
  homeSaved: {
    web: "Your progress is saved in this browser. Use the same browser on the same device to keep it.",
    app: "Your progress is saved in the app, on this phone. Deleting the app deletes it.",
  },
  // §3 hidden link text (read by VoiceOver) and the visible ChatGPT label
  opensFeedback: { web: "(opens in a new tab)", app: "(opens in Safari)" },
  opensCredit: { web: " (opens in a new tab)", app: " (opens in Safari)" },
  chatgptLabel: { web: "Open ChatGPT in a new tab", app: "Open ChatGPT in Safari" },
  // §4a Privacy page
  privacyReminders: "Your reminder choices",
  privacyRemindersRest: ", only if you answer the reminder card, use the Lesson reminders switch or tap Remind me tomorrow.",
  privacyWhere: {
    web: "All of this is saved only in this browser, on this device. It is not sent to us, and we can't see it. If you use another device or browser, you start fresh there.",
    app: "All of this is saved only in the app, on this phone. It is not sent to us, and we can't see it. If you use another phone or the website, you start fresh there.",
  },
  privacyRemindersNote: `Reminders are set by your iPhone itself, on this phone. Nothing is sent to us, and we don't see when you open the app. You can turn them off on the Me page, or for ${N} in your iPhone Settings.`,
  privacyClear: {
    web: "Press this button. It removes everything this app saved on this device: your finished lessons, project work, XP, badges, streak, nickname, avatar, extras and title, your theme, motion and unit list choices, and your age choice.",
    app: "Press this button. It removes everything the app saved on this phone: your finished lessons, project work, XP, badges, streak, nickname, avatar, extras and title, your theme, motion and unit list choices, your reminder choices, and your age choice. It also cancels any reminders.",
  },
  privacyClearAlt: { web: "Clearing your browser's data for this website does the same.", app: "Deleting the app does the same." },
  // §4b Me page, "Your data"
  meListReminders: "Your reminder choices",
  meSentNote: { web: "Nothing is sent to us. Another device starts fresh.", app: "Nothing is sent to us, and reminders are set by this phone. Another phone, or the website, starts fresh." },
  meClearNote: { web: "Asks first. It removes everything in the list above from this device.", app: "Asks first. It removes everything in the list above from this phone and cancels any reminders." },
  // §4c the Clear button's messages
  clearConfirm: {
    web: "Clear everything on this device? Your finished lessons, project work, XP, badges, streak, nickname, avatar, extras and title, theme, motion and unit list choices, and age choice will be gone. This can't be undone.",
    app: "Clear everything on this phone? Your finished lessons, project work, XP, badges, streak, nickname, avatar, extras and title, theme, motion and unit list choices, reminder choices and age choice will be gone, and any reminders are cancelled. This can't be undone.",
  },
  clearDone: {
    web: "Done. Your finished lessons, project work, XP, badges, streak, nickname, avatar, extras and title, theme, motion and unit list choices, and age choice are cleared from this device.",
    app: "Done. Your finished lessons, project work, XP, badges, streak, nickname, avatar, extras and title, theme, motion and unit list choices, reminder choices and age choice are cleared from this phone. Any reminders are cancelled.",
  },
  // "Also found"
  projectChecklist: { web: "Tick each one when you've done it. Saved in this browser.", app: "Tick each one when you've done it. Saved on this phone." },
  scamSaved: { web: "Your work is saved in this browser only. Nothing is posted or shared.", app: "Your work is saved on this phone only. Nothing is posted or shared." },
  // Lead's L-D (QA recheck of 50b8cc4), same pattern as the Writer's "in this browser" → "on this phone"
  scamStartOver: {
    web: "Start over? This clears your rules, examples, checklist and final-test runs in this browser.",
    app: "Start over? This clears your rules, examples, checklist and final-test runs on this phone.",
  },
  badgesMeta: { web: "Your XP, badges and day streak. Saved in this browser only.", app: "Your XP, badges and day streak. Saved on this phone only." },
  buildsMeta: { web: "What you've built, your XP, streak and badges. Saved in this browser only.", app: "What you've built, your XP, streak and badges. Saved on this phone only." },
  badgesWhere: {
    web: "Rewards live in this browser only. Another browser starts at zero; \u201cClear my progress\u201d removes them.",
    app: "Rewards live on this phone only. Another phone starts at zero; \u201cClear my progress\u201d removes them.",
  },
} as const;

/**
 * Fix round (QA #36 M3, "Also found"): the app's words inside markdown pages (content/about.md, lesson 14). Each `web`
 * is exactly as it appears in the built HTML. appHtml() swaps it for both versions (marked data-app-text) in the app
 * build only; the website build never calls it.
 */
export const APP_HTML_TEXT = [
  { web: "Your progress stays in your browser, on your device.", app: "Your progress stays in the app, on your phone." },
  { web: "Open your AI assistant in another browser tab.", app: "Open your AI assistant in Safari or its own app." },
] as const;

export function appHtml(html: string): string {
  let out = html;
  for (const t of APP_HTML_TEXT) {
    out = out.split(t.web).join(`<span data-app-text="app">${t.app}</span><span data-app-text="web">${t.web}</span>`);
  }
  return out;
}

/** The notification limits the Writer worked to. */
export const NOTIFICATION_TITLE_MAX = 40;
export const NOTIFICATION_BODY_MAX = 110;
