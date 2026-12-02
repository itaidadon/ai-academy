// Outside links, each in ONE place.

/**
 * The beta feedback form (a Google Form, Itai Dec 2). Empty = the card on /course is hidden, so a
 * dead link never ships. Never add anything about the learner to it (no progress, no nickname).
 */
export const FEEDBACK_FORM_URL = "https://docs.google.com/forms/d/e/1FAIpQLSdgl7ncotYMl-J6sMNGhRSL4ewMhNt5smKfgB4bkjLyB9Xa-w/viewform";

/** Test builds (AI_ACADEMY_FIXTURES=1, never on the live site) use a placeholder so the card can be checked. */
const TEST_FORM_URL = "https://example.com/test-feedback-form";

/** The form link to show, or null: https only. The app never adds anything to it. */
export function feedbackFormUrl(url = FEEDBACK_FORM_URL, fixtures = false): string | null {
  const u = url || (fixtures ? TEST_FORM_URL : "");
  if (!u) return null;
  try {
    const p = new URL(u);
    return p.protocol === "https:" ? u : null;
  } catch {
    return null;
  }
}
