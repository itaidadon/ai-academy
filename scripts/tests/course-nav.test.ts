// /course sidebar setting: one key under the app prefix, applied before paint, wiped by "Clear my progress".
// Run: node --experimental-strip-types scripts/tests/course-nav.test.ts
import fs from "node:fs";
import { COURSE_NAV_KEY, courseNavScript, isCourseNav } from "../../lib/course-nav.ts";
import { APP_PREFIX, clearAppData } from "../../lib/age-gate.ts";
import { FEEDBACK_FORM_URL, feedbackFormUrl } from "../../lib/links.ts";

let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` (got ${JSON.stringify(got)}, want ${JSON.stringify(want)})`}`);
};
eq("key name", COURSE_NAV_KEY, "ai-academy:course-nav:v1");
eq("under the app prefix (Clear and under-13 wipe it)", COURSE_NAV_KEY.startsWith(APP_PREFIX), true);
eq("values", ["open", "rail", "closed", null].map(isCourseNav), [true, true, false, false]);
function run(saved: string | null, throws = false) {
  const html = { dataset: {} as Record<string, string> };
  const localStorage = { getItem: (k: string) => { if (throws) throw new Error("blocked"); return k === COURSE_NAV_KEY ? saved : null; } };
  new Function("localStorage", "document", courseNavScript)(localStorage, { documentElement: html });
  return html.dataset.courseNav ?? null;
}
eq("nothing saved: open (no attribute)", run(null), null);
eq("rail saved: data-course-nav=rail before paint", run("rail"), "rail");
eq("open saved: no attribute", run("open"), null);
eq("junk ignored; blocked storage is fine", [run("x"), run(null, true)], [null, null]);
const store = new Map<string, string>([[COURSE_NAV_KEY, "rail"], ["other", "1"]]);
const s = { get length() { return store.size; }, key: (i: number) => [...store.keys()][i] ?? null, getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
clearAppData(s);
eq("Clear wipes it", store.has(COURSE_NAV_KEY), false);
const privacy = fs.readFileSync(new URL("../../app/privacy/page.tsx", import.meta.url), "utf8");
eq("Privacy lists it and the Clear line names it", [privacy.includes("course map unit list"), privacy.includes("motion and unit list settings")], [true, true]);
// Feedback form link (end of /course)
eq("feedback: empty constant hides the card (live build)", feedbackFormUrl("", false), null);
eq("feedback: the live link is Itai's Google Form, no query string", [FEEDBACK_FORM_URL.startsWith("https://docs.google.com/forms/"), new URL(FEEDBACK_FORM_URL).search, feedbackFormUrl(FEEDBACK_FORM_URL, false)], [true, "", FEEDBACK_FORM_URL]);
eq("feedback: test builds get a placeholder", feedbackFormUrl("", true), "https://example.com/test-feedback-form");
eq("feedback: a real https link shows", feedbackFormUrl("https://forms.gle/abc", false), "https://forms.gle/abc");
eq("feedback: not https -> hidden", [feedbackFormUrl("http://forms.gle/abc", false), feedbackFormUrl("javascript:alert(1)", false), feedbackFormUrl("not a url", false)], [null, null, null]);
eq("feedback: the shipped constant is empty or https (no dead link)", FEEDBACK_FORM_URL === "" || feedbackFormUrl(FEEDBACK_FORM_URL, false) !== null, true);
eq("feedback: Privacy says the form is run by Google Forms", privacy.includes("run by Google Forms"), true);

console.log(fails ? `\n${fails} failed` : "\nAll course nav tests passed");
process.exit(fails ? 1 : 0);
