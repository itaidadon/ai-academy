// Every word the iPhone app adds (Brief #36), in ONE place, so the Writer's text is easy to change.
// Source: the Writer's draft claude/writing/app-notifications.md (Dec 9). Picks 2A (day 2) and 5A (day 5); 2B and 5B
// are not used. DRAFT: QA and Itai have not approved it yet. The product name always comes from PRODUCT_NAME.
// Two short labels the draft has no line for are marked "Builder's placeholder" below.
import { PRODUCT_NAME } from "./brand.ts";

const N = PRODUCT_NAME;

export const APP_COPY = {
  /** §1: the "Want a nudge?" card after lesson 1.1's end sheet. Apple's prompt shows only after the main button. */
  nudge: {
    title: "Want a nudge?",
    body: "Get up to 2 reminders for a short lesson. They're set on this phone, and nothing is sent to us. Turn them off any time in Settings.",
    yes: "Yes, remind me",
    no: "No thanks",
    /** Builder's placeholder: closes the card after the "No problem" line. Writer to confirm. */
    close: "OK",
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
    /** Builder's placeholder: the Me page section heading. Writer to confirm. */
    heading: "Reminders",
    label: "Lesson reminders",
    helper: "Up to 2 reminders, 1 and 4 days after your last visit. Set on this phone. Nothing is sent to us.",
    helperBlocked: `Notifications for ${N} are off in iPhone Settings.`,
    /** Builder's placeholder, testers' builds only (hidden; 7 taps on the heading). */
    testMode: "Test mode: reminders come 1 and 2 minutes after your last visit.",
  },
} as const;

/** The notification limits the Writer worked to. */
export const NOTIFICATION_TITLE_MAX = 40;
export const NOTIFICATION_BODY_MAX = 110;
