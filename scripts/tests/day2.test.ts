// Brief #35 "day-2 return": Up next lines, the premium rule, the home-screen tip and the calendar file.
// Run: node --experimental-strip-types scripts/tests/day2.test.ts (after the lesson build)
import fs from "node:fs";
import { HOME_TIP_KEY, PREMIUM_OPEN_IN_BETA, buildIcs, esc, calendarText, currentAccess, shouldShowTip, showUpNext, tipCopy, tipPlatform, tomorrowSameTime, upNextFor } from "../../lib/day2.ts";
import { PRODUCT_NAME, SITE_URL } from "../../lib/brand.ts";

let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : `\n     got  ${JSON.stringify(got)}\n     want ${JSON.stringify(want)}`}`);
};
type L = { order: number; seq?: number; label: string; draft: boolean; premium: boolean; upNext: string; title: string };
const lessons: L[] = JSON.parse(fs.readFileSync(new URL("../../lib/lessons.generated.json", import.meta.url), "utf8"));
const course = lessons.filter((l) => !l.draft && l.seq !== undefined).sort((a, b) => a.seq! - b.seq!);

// --- Up next: every lesson in the course has a line, short, with no pressure words
eq("33 lessons in the course", course.length, 33);
for (const l of course) {
  const u = upNextFor(l.order, lessons);
  eq(`${l.label}: has an Up next line, 90 characters or fewer`, !!u && u.text.length > 0 && u.text.length <= 90, true);
}
const pressure = /\b(tomorrow|streak|don't miss|hurry|lose|lost|last chance|only \d|left|XP|days?)\b|!{2,}/i;
eq("no countdown, loss or streak words in any Up next line", course.filter((l) => pressure.test(l.upNext)).map((l) => `${l.label}: ${l.upNext}`), []);
eq("drafts have no line", lessons.filter((l) => l.draft).map((l) => upNextFor(l.order, lessons)), lessons.filter((l) => l.draft).map(() => null));
const label = (s: string) => course.find((l) => l.label === s)!;
eq("1.1's line is about 1.2 (the green apple)", upNextFor(label("1.1").order, lessons)!.text, "A model trained only on red apples meets a green one. What will it guess?");
eq("1.4's line is QA's fixed pet-door line", upNextFor(label("1.4").order, lessons)!.text, "A smart pet door learned from lots of big dogs. Who gets locked out?");
eq("6.4's line is QA's fixed one", upNextFor(label("6.4").order, lessons)!.text, "Can one person vote 50 times in your poll? Probably. What would stop them?");
eq("the last lesson (6.6) gets the calm 'finished' line", upNextFor(course[course.length - 1].order, lessons)!.text, "You've finished the course. Come back any time to try a lesson again.");
// Which lines point into a premium unit: 4.4 (-> 5.1) and every lesson of Units 5 and 6 except the last one (6.6 points nowhere)
const into = course.filter((l) => upNextFor(l.order, lessons)!.targetPremium).map((l) => l.label);
eq("lines that point into a premium lesson", into, ["4.4", ...course.filter((l) => l.premium && l.label !== "6.6").map((l) => l.label)]);
eq("4.4 -> 5.1 points into a premium unit; 1.1 -> 1.2 does not", [upNextFor(label("4.4").order, lessons)!.targetPremium, upNextFor(label("1.1").order, lessons)!.targetPremium], [true, false]);
// --- Itai's rule: after the beta, hide lines that point into a premium unit the learner can't open
eq("beta: premium is open to everyone", [PREMIUM_OPEN_IN_BETA, currentAccess()], [true, { premiumOpen: true, hasPremium: false }]);
eq("beta: every line shows", course.every((l) => showUpNext(upNextFor(l.order, lessons)!.targetPremium, currentAccess())), true);
const after = { premiumOpen: false, hasPremium: false };
eq("after the beta, free learner: premium-pointing lines hidden, others shown", [showUpNext(true, after), showUpNext(false, after)], [false, true]);
eq("after the beta, premium learner: all shown", showUpNext(true, { premiumOpen: false, hasPremium: true }), true);
eq("after the beta, free learner sees no line on 4.4 or in Units 5-6 (except 6.6's)", course.filter((l) => showUpNext(upNextFor(l.order, lessons)!.targetPremium, after)).map((l) => l.label).filter((x) => /^[56]\.|^4\.4$/.test(x)), ["6.6"]);

// --- Home-screen tip
const UA = {
  iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1",
  ipad: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15",
  android: "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36",
  mac: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36",
  windows: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36",
};
eq("platform: iPhone", tipPlatform(UA.iphone, 5, false), "iphone");
eq("platform: iPad (reports a Mac, has touch) -> iPhone steps", tipPlatform(UA.ipad, 5, false), "iphone");
eq("platform: Android", tipPlatform(UA.android, 5, false), "android");
eq("platform: Mac and Windows desktops -> no tip", [tipPlatform(UA.mac, 0, false), tipPlatform(UA.windows, 0, false)], [null, null]);
eq("platform: inside an installed web app -> no tip", [tipPlatform(UA.iphone, 5, true), tipPlatform(UA.android, 5, true)], [null, null]);
eq("tip key is an app key (cleared with 'Clear my progress')", HOME_TIP_KEY, "ai-academy:home-tip:v1");
eq("show once: phone + 1.1 done + never shown", shouldShowTip("iphone", true, null), true);
eq("not before 1.1 is done", shouldShowTip("android", false, null), false);
eq("never again once shown, or after Got it / Not now", ["shown", "got-it", "not-now"].map((s) => shouldShowTip("android", true, s)), [false, false, false]);
eq("never on a desktop", shouldShowTip(null, true, null), false);
const ip = tipCopy("iphone", PRODUCT_NAME), ipOk = tipCopy("iphone", PRODUCT_NAME, true), an = tipCopy("android", PRODUCT_NAME);
eq("tip title", ip.title, `Open ${PRODUCT_NAME} in one tap`);
eq("iPhone, switch not confirmed on a real iPhone: fallback body (no progress claim), 2 steps", [ip.body, ip.steps.length, ip.steps.some((s) => s.includes("Open as Web App"))], [`Add ${PRODUCT_NAME} to your home screen. It opens like an app.`, 2, false]);
eq("iPhone, once confirmed: progress body + step 3 'Turn off Open as Web App'", [ipOk.body.includes("your progress is still there"), ipOk.steps.length, ipOk.steps[2].startsWith("Turn off **Open as Web App**")], [true, 3, true]);
eq("Android: QA's step 2 (Install or Create shortcut)", an.steps, ["Tap the **⋮** menu, top right.", "Tap **Add to Home screen**, then **Install** (or **Create shortcut**), then **Add**."]);

// --- Calendar file
const now = new Date(2026, 11, 14, 19, 7, 33); // Mon Dec 14, 7:07:33 pm local
const start = tomorrowSameTime(now);
eq("starts tomorrow at the same time (to the minute)", [start.getFullYear(), start.getMonth(), start.getDate(), start.getHours(), start.getMinutes(), start.getSeconds()], [2026, 11, 15, 19, 7, 0]);
const endOfMonth = tomorrowSameTime(new Date(2026, 11, 31, 8, 30));
eq("Dec 31 -> Jan 1 next year", [endOfMonth.getFullYear(), endOfMonth.getMonth(), endOfMonth.getDate(), endOfMonth.getHours()], [2027, 0, 1, 8]);
const ics = buildIcs(now, PRODUCT_NAME, SITE_URL, "test-uid");
const unfolded = ics.replace(/\r\n /g, "");
const lines = unfolded.split("\r\n").filter(Boolean);
const field = (k: string) => lines.find((l) => l.startsWith(k + ":"))?.slice(k.length + 1);
const z = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
eq("ics: CRLF line endings only", /(^|[^\r])\n/.test(ics), false);
eq("ics: one calendar, one event", [lines[0], lines[lines.length - 1], lines.filter((l) => l === "BEGIN:VEVENT").length], ["BEGIN:VCALENDAR", "END:VCALENDAR", 1]);
eq("ics: VERSION 2.0 and a PRODID", [field("VERSION"), !!field("PRODID")], ["2.0", true]);
eq("ics: NO repeat (no RRULE, RDATE or EXRULE)", /RRULE|RDATE|EXRULE/.test(ics), false);
eq("ics: start tomorrow, 10 minutes long, in UTC", [field("DTSTART"), field("DTEND")], [z(start), z(new Date(start.getTime() + 10 * 60_000))]);
eq("ics: title", field("SUMMARY"), `${PRODUCT_NAME}: 10 minutes`);
eq("ics: description (escaped), with the live address and the same-browser note", field("DESCRIPTION"), `One short lesson on how AI works. Open ${SITE_URL}\\n\\nUse the same browser as last time to keep your progress.\\n\\nYou can move or delete this event any time.`);
eq("ics: UID on the live host", field("UID"), `test-uid@${new URL(SITE_URL).hostname}`);
eq("ics: no line over 75 octets (folded)", ics.split("\r\n").every((l) => new TextEncoder().encode(l).length <= 75), true);
eq("ics: file name", calendarText(PRODUCT_NAME, SITE_URL).fileName, `${PRODUCT_NAME.toLowerCase()}-10-minutes.ics`);
const special = buildIcs(now, "A, B; C", SITE_URL, "x").replace(/\r\n /g, "");
eq("ics escape: backslash, semicolon, comma, newline", esc("a\\b;c,d\ne"), "a\\\\b\\;c\\,d\\ne");
eq("ics: a ';' and ',' in the title are escaped", special.includes("SUMMARY:A\\, B\\; C: 10 minutes"), true);
const semi = buildIcs(now, PRODUCT_NAME, "https://glimzu.com/a;b", "x").replace(/\r\n /g, "");
eq("ics: a ';' in the description is escaped", semi.split("\r\n").find((l) => l.startsWith("DESCRIPTION:"))!.includes("Open https://glimzu.com/a\\;b\\n"), true);
eq("ics: no unescaped ';' left in SUMMARY or DESCRIPTION", [special, semi].flatMap((t) => t.split("\r\n").filter((l) => /^(SUMMARY|DESCRIPTION):/.test(l))).every((l) => !/[^\\];/.test(l.slice(l.indexOf(":") + 1))), true);

console.log(fails ? `\n${fails} failed` : "\nAll day-2 return tests passed");
process.exit(fails ? 1 : 0);
