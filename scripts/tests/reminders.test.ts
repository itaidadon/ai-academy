// Brief #36: lesson reminders in the iPhone app (lib/reminders.ts), the app's words (lib/app-strings.ts), the
// phone-only helpers (lib/native.ts) and the app's config files (capacitor.config.ts, ios/).
// Run: node --experimental-strip-types scripts/tests/reminders.test.ts
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  EMPTY_REMINDERS,
  ID_DAY2,
  ID_DAY5,
  ID_TOMORROW,
  REMINDERS_KEY,
  day2At,
  day5At,
  deniedLine,
  isQuiet,
  outOfQuietHours,
  parseReminders,
  plan,
  readReminders,
  saveReminders,
  shouldShowNudge,
  tapRoute,
  tidy,
  toPerm,
  tomorrowAt,
  type ReminderState,
} from "../../lib/reminders.ts";
import { APP_COPY, APP_HTML_TEXT, APP_PAGE_TEXT, NOTIFICATION_BODY_MAX, NOTIFICATION_TITLE_MAX, appHtml } from "../../lib/app-strings.ts";
import { APP_TEXT_CSS } from "../../lib/app-build.ts";
// @ts-expect-error plain .mjs build helper, no types
import { APP_MARKERS, PAGE_MARKERS, VARIANTS, appAliases, makeVariant, missingMarkers, strayImports } from "../app-variants.mjs";
import { PRODUCT_NAME } from "../../lib/brand.ts";
import { APP_PREFIX } from "../../lib/age-gate.ts";
import { coldLoadScript, isExternalHref, safeColdRoute } from "../../lib/native.ts";

let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : `\n     got  ${JSON.stringify(got)}\n     want ${JSON.stringify(want)}`}`);
};
const at = (y: number, mo: number, d: number, h: number, mi = 0) => new Date(y, mo - 1, d, h, mi, 0, 0);
const hm = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
const on: ReminderState = { ...EMPTY_REMINDERS, asked: "yes", on: true };
const ids = (p: { id: number }[]) => p.map((x) => x.id);

// --- Times: day 2 = next day same time, day 5 = 4 days later, quiet hours 21:00-08:00 move to 17:00
eq("day 2: next day, same time (15:40 → 15:40)", hm(day2At(at(2026, 12, 10, 15, 40))), "2026-12-11 15:40");
eq("day 5: 4 days later, same time", hm(day5At(at(2026, 12, 10, 15, 40))), "2026-12-14 15:40");
eq("day 2 at 21:30 moves to 17:00 that day", hm(day2At(at(2026, 12, 10, 21, 30))), "2026-12-11 17:00");
eq("day 2 at 02:10 moves to 17:00 that day", hm(day2At(at(2026, 12, 10, 2, 10))), "2026-12-11 17:00");
eq("day 5 at 23:59 moves to 17:00", hm(day5At(at(2026, 12, 10, 23, 59))), "2026-12-14 17:00");
eq("07:59 is quiet, 08:00 is not", [isQuiet(at(2026, 1, 1, 7, 59)), isQuiet(at(2026, 1, 1, 8, 0))], [true, false]);
eq("20:59 is not quiet, 21:00 is", [isQuiet(at(2026, 1, 1, 20, 59)), isQuiet(at(2026, 1, 1, 21, 0))], [false, true]);
eq("a daytime time is kept as it is", hm(outOfQuietHours(at(2026, 3, 3, 12, 5))), "2026-3-3 12:05");
eq("end of month rolls over (Dec 31 → Jan 1 and Jan 4)", [hm(day2At(at(2026, 12, 31, 10))), hm(day5At(at(2026, 12, 31, 10)))], ["2027-1-1 10:00", "2027-1-4 10:00"]);
eq("every planned time is in the future, at any hour of the day", Array.from({ length: 48 }, (_, i) => at(2026, 12, 10, 0, i * 30)).every((n) => day2At(n) > n && day5At(n) > day2At(n)), true);

// --- What gets scheduled
const now = at(2026, 12, 10, 15, 0);
eq("on + allowed + 13+: day 2 and day 5", plan({ now, state: on, granted: true, ageOk: true }).map((p) => [p.id, hm(p.at)]), [
  [ID_DAY2, "2026-12-11 15:00"],
  [ID_DAY5, "2026-12-14 15:00"],
]);
eq("never without iPhone permission", plan({ now, state: on, granted: false, ageOk: true }), []);
eq("never without a saved 13+ age (under 13 saves nothing)", plan({ now, state: on, granted: true, ageOk: false }), []);
eq("never after 'No thanks'", plan({ now, state: { ...on, asked: "no" }, granted: true, ageOk: true }), []);
eq("never with the switch off", plan({ now, state: { ...on, on: false }, granted: true, ageOk: true }), []);
eq("never before the card is answered", plan({ now, state: EMPTY_REMINDERS, granted: true, ageOk: true }), []);
// Coming back = start over: planning again later moves both reminders on from the new "now".
const later = at(2026, 12, 12, 9, 30);
eq("come back 2 days later: both start over from then", plan({ now: later, state: on, granted: true, ageOk: true }).map((p) => hm(p.at)), ["2026-12-13 09:30", "2026-12-16 09:30"]);
eq("fixed IDs 1, 2 and 5", [ID_TOMORROW, ID_DAY2, ID_DAY5], [1, 2, 5]);

// --- "Remind me tomorrow": one reminder next day; that day's day-2 reminder is skipped, day 5 stays
const t = tomorrowAt(now).getTime();
eq("'Remind me tomorrow' is tomorrow, same time (quiet hours apply)", [hm(new Date(t)), hm(tomorrowAt(at(2026, 12, 10, 22, 15)))], ["2026-12-11 15:00", "2026-12-11 17:00"]);
eq("tomorrow set + reminders on: tomorrow and day 5, no day 2 (one message, not two)", ids(plan({ now, state: { ...on, tomorrowAt: t }, granted: true, ageOk: true })), [ID_TOMORROW, ID_DAY5]);
eq("tomorrow set, opened again later that day: still no day 2", ids(plan({ now: at(2026, 12, 10, 19, 0), state: { ...on, tomorrowAt: t }, granted: true, ageOk: true })), [ID_TOMORROW, ID_DAY5]);
eq("tomorrow set, series off: just the one reminder", ids(plan({ now, state: { ...EMPTY_REMINDERS, tomorrowAt: t }, granted: true, ageOk: true })), [ID_TOMORROW]);
eq("tomorrow set but already passed: dropped, day 2 is back", ids(plan({ now: at(2026, 12, 11, 16, 0), state: { ...on, tomorrowAt: t }, granted: true, ageOk: true })), [ID_DAY2, ID_DAY5]);
eq("tidy() drops a passed 'tomorrow'", tidy({ ...on, tomorrowAt: t }, at(2026, 12, 11, 16, 0)).tomorrowAt, null);
eq("tidy() keeps a future 'tomorrow'", tidy({ ...on, tomorrowAt: t }, now).tomorrowAt, t);
eq("tomorrow is never set without permission", plan({ now, state: { ...on, tomorrowAt: t }, granted: false, ageOk: true }), []);

// --- Test mode (testers' builds): 1 and 2 minutes
const tm = plan({ now, state: { ...on, test: true }, granted: true, ageOk: true });
eq("test mode: 1 and 2 minutes later, no quiet hours", tm.map((p) => (p.at.getTime() - now.getTime()) / 60000), [1, 2]);
eq("test mode at 23:00 still 1 and 2 minutes", plan({ now: at(2026, 12, 10, 23, 0), state: { ...on, test: true }, granted: true, ageOk: true }).map((p) => hm(p.at)), ["2026-12-10 23:01", "2026-12-10 23:02"]);

// --- The card
const base = { native: true, firstLessonDone: true, blocked: false, ageOk: true, state: EMPTY_REMINDERS };
eq("card: in the app, after 1.1, nothing on screen, never answered", shouldShowNudge(base), true);
eq("card: never on the website", shouldShowNudge({ ...base, native: false }), false);
eq("card: not before lesson 1.1 is done", shouldShowNudge({ ...base, firstLessonDone: false }), false);
eq("card: waits while the end sheet (a dialog) is open", shouldShowNudge({ ...base, blocked: true }), false);
eq("card: not without a 13+ age", shouldShowNudge({ ...base, ageOk: false }), false);
eq("card: once only ('Yes' or 'No thanks' saved)", [shouldShowNudge({ ...base, state: on }), shouldShowNudge({ ...base, state: { ...EMPTY_REMINDERS, asked: "no" } })], [false, false]);

// --- Permission lines
eq("Capacitor permission words", ["granted", "denied", "prompt", "prompt-with-rationale", undefined].map((d) => toPerm(d)), ["granted", "denied", "ask", "ask", "ask"]);
eq("blocked before we asked → iPhone Settings line; said no now → 'No problem'", [deniedLine("denied"), deniedLine("ask")], ["blocked", "noProblem"]);

// --- Tap goes to the Course page, anything odd goes Home
eq("tap: Course page", tapRoute({ route: "/course" }), "/course");
eq("tap: Home for a missing or unknown route", [tapRoute(undefined), tapRoute({}), tapRoute({ route: "https://evil.example" }), tapRoute({ route: "/me" })], ["/", "/", "/", "/"]);

// --- Saved state
const mem = new Map<string, string>();
const store = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
eq("key starts with the app prefix (so 'Clear' removes it)", REMINDERS_KEY.startsWith(APP_PREFIX), true);
eq("nothing saved → never asked, off", readReminders(store), EMPTY_REMINDERS);
saveReminders(store, { ...on, tomorrowAt: t });
eq("saved and read back", readReminders(store), { ...on, tomorrowAt: t });
eq("garbage → never asked, off", [parseReminders("{"), parseReminders('{"asked":"maybe","on":"yes","tomorrowAt":"x"}')], [EMPTY_REMINDERS, EMPTY_REMINDERS]);
eq("blocked storage → never asked, off", readReminders({ getItem: () => { throw new Error("blocked"); }, setItem: () => {} }), EMPTY_REMINDERS);

// --- Words (Writer's draft, picks 2A and 5A)
const notes = [APP_COPY.day2, APP_COPY.day5, { title: APP_COPY.tomorrow.title, body: APP_COPY.tomorrow.body }];
eq(`notification titles ≤ ${NOTIFICATION_TITLE_MAX} characters`, notes.filter((n) => n.title.length > NOTIFICATION_TITLE_MAX).map((n) => n.title), []);
eq(`notification bodies ≤ ${NOTIFICATION_BODY_MAX} characters`, notes.filter((n) => n.body.length > NOTIFICATION_BODY_MAX).map((n) => n.body), []);
eq("day 2 is pick 2A, with the product name", APP_COPY.day2.title, `How's ${PRODUCT_NAME} going?`);
eq("day 5 is pick 5A", APP_COPY.day5.title, "One thing you'd change?");
const all = JSON.stringify(APP_COPY);
eq("2B and 5B are not in the app", [all.includes("A short lesson, if you like"), all.includes("is here when you want it")], [false, false]);
eq("no pressure words in any app text", /\b(streak|don't miss|hurry|last chance|lose|lost|XP)\b/i.test(all), false);
eq("no hard-coded product name in lib/app-strings.ts (PRODUCT_NAME only)", fs.readFileSync(new URL("../../lib/app-strings.ts", import.meta.url), "utf8").replace(/PRODUCT_NAME/g, "").includes(PRODUCT_NAME), false);

// --- Phone helpers (lib/native.ts)
const origin = "capacitor://localhost";
eq("external links: other https/http sites", ["https://chatgpt.com/", "http://example.com/x", "https://docs.google.com/forms/x"].map((h) => isExternalHref(h, origin)), [true, true, true]);
eq("not external: in-app paths, anchors, mailto, empty", ["/course", "#top", "mailto:a@b.c", "", null, "capacitor://localhost/me"].map((h) => isExternalHref(h, origin)), [false, false, false, false, false, false]);
eq("cold route: in-app paths only", ["/lessons/x", "/course#unit-1-title", "/", "//evil.example/x", "https://x.y", null].map((r) => safeColdRoute(r)), ["/lessons/x", "/course#unit-1-title", null, null, null, null]);
const cs = coldLoadScript();
eq("cold-load script: only inside the app, keeps Home, remembers the page", [cs.includes("messageHandlers.bridge"), cs.includes('p!=="/"'), cs.includes('location.replace("/")'), cs.includes("sessionStorage.setItem")], [true, true, true, true]);
// Run the script in a fake page: native + deep address → Home, page remembered. Website → nothing happens.
function runCold(native: boolean, path: string, withDocument = false) {
  const ss = new Map<string, string>();
  let replaced: string | null = null;
  const w: Record<string, unknown> = native ? { webkit: { messageHandlers: { bridge: {} } } } : {};
  const loc = { pathname: path, search: "?a=1", hash: "", replace: (u: string) => (replaced = u) };
  const attrs: string[] = [];
  const styles: string[] = [];
  const doc = withDocument
    ? {
        documentElement: { setAttribute: (k: string) => attrs.push(k) },
        createElement: () => ({ textContent: "" }),
        head: { appendChild: (el: { textContent: string }) => styles.push(el.textContent) },
      }
    : undefined;
  new Function("window", "location", "sessionStorage", "document", cs)(w, loc, { setItem: (k: string, v: string) => ss.set(k, v) }, doc);
  return withDocument ? { replaced, saved: [...ss.values()][0] ?? null, attrs, styles } : { replaced, saved: [...ss.values()][0] ?? null };
}
eq("cold load of /lessons/x in the app → Home, /lessons/x?a=1 remembered", runCold(true, "/lessons/x"), { replaced: "/", saved: "/lessons/x?a=1" });
eq("cold load of / in the app → nothing", runCold(true, "/"), { replaced: null, saved: null });
eq("deep page on the website → nothing", runCold(false, "/lessons/x"), { replaced: null, saved: null });
eq("cold load without a document still goes Home", runCold(true, "/lessons/x"), { replaced: "/", saved: "/lessons/x?a=1" });
eq("in the app: <html data-native> + the app-words CSS, then Home", runCold(true, "/lessons/x", true), { replaced: "/", saved: "/lessons/x?a=1", attrs: ["data-native"], styles: [APP_TEXT_CSS] });
eq("not in the app (app build in a browser): no data-native, CSS still added (website words show)", runCold(false, "/", true), { replaced: null, saved: null, attrs: [], styles: [APP_TEXT_CSS] });
eq("app-words CSS: app words hidden outside the app, website words hidden inside it", [APP_TEXT_CSS.includes('html:not([data-native]) [data-app-text="app"]{display:none'), APP_TEXT_CSS.includes('html[data-native] [data-app-text="web"]{display:none')], [true, true]);

// --- Fix round (QA #36 M1 + M3): app words on shared pages
const read = (f: string) => fs.readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
eq("nudge card: 'on the Me page', not 'Settings'; 'any time' cut (L9)", [APP_COPY.nudge.body.includes("Turn them off on the Me page."), APP_COPY.nudge.body.includes("Settings"), APP_COPY.nudge.body.includes("any time")], [true, false, false]);
eq("Writer §5: close 'Got it', heading 'Reminders', new test-mode line", [APP_COPY.nudge.close, APP_COPY.settings.heading, APP_COPY.settings.testMode.startsWith("Test mode is on.") && APP_COPY.settings.testMode.endsWith("Tap Reminders 7 times to turn it off.")], ["Got it", "Reminders", true]);
for (const v of VARIANTS as { file: string; changes: { find: string; replace: string }[] }[]) {
  let ok = true;
  try {
    makeVariant(read(v.file), v.changes, v.file);
  } catch {
    ok = false;
  }
  eq(`app version of ${v.file}: every change matches the website file exactly once`, ok, true);
}
const unq = (x: string) => x.replace(/&apos;/g, "'").replace(/&ldquo;/g, "\u201c").replace(/&rdquo;/g, "\u201d");
const webIn = {
  "components/me/me-page.tsx": ["meSentNote", "meClearNote"],
  "components/age/clear-device-button.tsx": ["clearDone", "clearConfirm"],
  "components/project/scam-tester.tsx": ["scamSaved", "scamStartOver"],
  "app/builds/page.tsx": ["buildsMeta"],
  "components/lab/project-lab.tsx": ["chatgptLabel"],
  "app/page.tsx": ["homeSaved"],
  "app/privacy/page.tsx": ["privacyWhere", "privacyClear", "privacyClearAlt"],
  "app/badges/page.tsx": ["badgesWhere", "badgesMeta"],
  "app/projects/[slug]/page.tsx": ["projectChecklist"],
  "app/about/page.tsx": ["opensCredit"],
  "components/course/feedback-card.tsx": ["opensFeedback"],
} as const;
for (const [f, keys] of Object.entries(webIn)) {
  const src = unq(read(f)).replace(/\s+/g, " ");
  for (const k of keys) eq(`${k}: the website words are still in ${f}, unchanged`, src.includes((APP_PAGE_TEXT[k] as { web: string }).web), true);
}
// L-A: build:app's after-build markers
const copyNow = JSON.stringify([APP_COPY, APP_PAGE_TEXT]);
for (const m of APP_MARKERS as { what: string; text: string }[]) if (m.what.startsWith("app copy") || m.what.includes("text")) eq(`build:app marker "${m.text}" is current app text`, copyNow.includes(m.text), true);
eq("build:app markers: an empty folder misses every marker", missingMarkers("/nonexistent-out").length, APP_MARKERS.length + PAGE_MARKERS.length);
// QA L-A2: per-page markers are current app text; no shared component is imported a way the app build can't swap
const variantCode = JSON.stringify(VARIANTS);
const appOnlySrc = ["components/native/reminders-section.tsx", "components/native/remind-tomorrow.tsx"].map(read).join("\n");
for (const m of PAGE_MARKERS as { in: string; what: string; text: string }[]) {
  if (m.in === "html") eq(`page marker "${m.text}" (${m.what}) is current app text`, copyNow.includes(m.text), true);
  else eq(`page marker "${m.text}" (${m.what}) is in the app-only code`, variantCode.includes(m.text.replace(/^\./, "T.")) || appOnlySrc.includes(m.text), true);
}
eq("no stray (non-@/) imports of the 4 shared components in app/, components/, lib/", strayImports(fileURLToPath(new URL("../..", import.meta.url))), []);
{
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "stray-"));
  for (const d of ["app", "components/x", "lib"]) fs.mkdirSync(path.join(tmp, d), { recursive: true });
  fs.writeFileSync(path.join(tmp, "components/x/a.tsx"), 'import { ClearDeviceButton } from "../age/clear-device-button";\nimport { MePage } from "@/components/me/me-page";\n');
  eq("a relative import of a shared component is caught (the @/ one is fine)", strayImports(tmp), ["components/x/a.tsx: ../age/clear-device-button"]);
  fs.rmSync(tmp, { recursive: true, force: true });
}
const cfg = read("next.config.ts");
const aliasBlock = cfg.slice(cfg.indexOf("const APP_ALIASES"), cfg.indexOf("};", cfg.indexOf("const APP_ALIASES")));
const aliases = Object.fromEntries([...aliasBlock.matchAll(/"([^"]+)":\s*"([^"]+)"/g)].map((m) => [m[1], m[2]]));
eq("next.config.ts: app build aliases = app-only file + every app version", aliases, { "@/components/native/app-only": "./components/native/app-only.app.tsx", ...appAliases() });
eq("next.config.ts: only the app build uses the aliases", /const webConfig: NextConfig = \{[^]*?\};/.exec(cfg)?.[0].includes("turbopack"), false);
const gen = (f: string) => JSON.parse(read(`lib/${f}`));
const lessonsHtml = JSON.stringify(gen("lessons.generated.json"));
const aboutHtml = gen("about.generated.json").html as string;
for (const t of APP_HTML_TEXT) eq(`markdown: "${t.web.slice(0, 30)}…" is in the built pages (so the app can swap it)`, lessonsHtml.includes(t.web) || aboutHtml.includes(t.web), true);
eq("appHtml: both versions, marked", appHtml("<p>Open your AI assistant in another browser tab.</p>"), '<p><span data-app-text="app">Open your AI assistant in Safari or its own app.</span><span data-app-text="web">Open your AI assistant in another browser tab.</span></p>');
eq("website build: no page imports app-only code directly (only via components/native/app-only)", ["app/layout.tsx", "app/page.tsx"].map((f) => /components\/native\/(native-host|nudge-card|day-two-reminder|home-screen-tip|remind-tomorrow|reminders-section)"/.test(read(f))), [false, false]);

// --- App config in one place
const cap = fs.readFileSync(new URL("../../capacitor.config.ts", import.meta.url), "utf8");
eq("capacitor.config.ts: appName is PRODUCT_NAME", cap.match(/appName:\s*"([^"]+)"/)?.[1], PRODUCT_NAME);
eq("capacitor.config.ts: bundle ID com.glimzu.app, bundled files from out/", [cap.match(/appId:\s*"([^"]+)"/)?.[1], cap.match(/webDir:\s*"([^"]+)"/)?.[1]], ["com.glimzu.app", "out"]);
eq("capacitor.config.ts: no server.url (pages are bundled, not loaded from the web)", /server\s*:\s*\{[^}]*url/.test(cap), false);
const iosDir = new URL("../../ios/App/App/", import.meta.url);
if (fs.existsSync(iosDir)) {
  const plist = fs.readFileSync(new URL("Info.plist", iosDir), "utf8");
  eq("Info.plist: ITSAppUsesNonExemptEncryption = NO", /<key>ITSAppUsesNonExemptEncryption<\/key>\s*<false\/>/.test(plist), true);
  eq("Info.plist: display name from the config", /<key>CFBundleDisplayName<\/key>\s*<string>Glimzu<\/string>/.test(plist), true);
  const pm = fs.readFileSync(new URL("PrivacyInfo.xcprivacy", iosDir), "utf8");
  eq("PrivacyInfo.xcprivacy: UserDefaults with reason CA92.1", /NSPrivacyAccessedAPICategoryUserDefaults<\/string>\s*<key>NSPrivacyAccessedAPITypeReasons<\/key>\s*<array>\s*<string>CA92\.1<\/string>/.test(pm), true);
  eq("PrivacyInfo.xcprivacy: no tracking, no collected data", [/<key>NSPrivacyTracking<\/key>\s*<false\/>/.test(pm), /<key>NSPrivacyCollectedDataTypes<\/key>\s*<array\/>/.test(pm)], [true, true]);
  const pbx = fs.readFileSync(new URL("../App.xcodeproj/project.pbxproj", iosDir), "utf8");
  eq("Xcode project: PrivacyInfo.xcprivacy is in the app's Resources", /PrivacyInfo\.xcprivacy in Resources/.test(pbx), true);
  eq("Xcode project: bundle ID com.glimzu.app", /PRODUCT_BUNDLE_IDENTIFIER = com\.glimzu\.app;/.test(pbx), true);
} else {
  eq("ios/ project exists", false, true);
}

console.log(fails ? `\n${fails} FAILED` : "\nall passed");
process.exit(fails ? 1 : 0);
