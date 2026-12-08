// First-visit intro (Brief #27): who sees it, what's saved, old age brackets, existing learners.
// Run: node --experimental-strip-types scripts/tests/onboarding.test.ts
import { AGE_KEY, AGE_LABEL, ageHeadScript, ageLabel, forgetEverything, migrateSavedAge, readSavedAge, saveAge } from "../../lib/age-gate.ts";
import { existsSync, readFileSync } from "node:fs";
import { INTRO_CARDS, INTRO_MAP, INTRO_STEPS, cardLabel, entryView, hasOtherAppData, nicknameError, nicknameFromField, showBackToIntro, swipeTarget } from "../../lib/onboarding.ts";
import { PROFILE_KEY, readProfile } from "../../lib/profile.ts";
import { LESSONS_DONE_KEY } from "../../lib/progress.ts";
import { REWARDS_KEY } from "../../lib/rewards.ts";

let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : `\n     got  ${JSON.stringify(got)}\n     want ${JSON.stringify(want)}`}`);
};

class FakeStorage {
  m = new Map<string, string>();
  writes = 0;
  get length() {
    return this.m.size;
  }
  key(i: number) {
    return [...this.m.keys()][i] ?? null;
  }
  getItem(k: string) {
    return this.m.has(k) ? this.m.get(k)! : null;
  }
  setItem(k: string, v: string) {
    this.writes++;
    this.m.set(k, String(v));
  }
  removeItem(k: string) {
    this.m.delete(k);
  }
}

/** What a page load shows: runs the <head> script, then works out the view like the app does. */
function load(s: FakeStorage, pathname = "/", flags: { changing?: boolean; replaying?: boolean } = {}) {
  const html = { dataset: {} as Record<string, string> };
  new Function("localStorage", "location", "document", ageHeadScript())(s, { pathname }, { documentElement: html });
  const view = entryView({ age: readSavedAge(s), hasOtherData: hasOtherAppData(s), changing: !!flags.changing, replaying: !!flags.replaying, pathname });
  return { hidden: html.dataset.age === "ask", view };
}

/** Finishing the intro saves exactly this (components/onboarding/onboarding.tsx finish()). */
function finish(s: FakeStorage, age: string, profile: { nickname?: string; avatar?: string }) {
  const d = saveAge(s, age);
  if (profile.nickname || profile.avatar) s.setItem(PROFILE_KEY, JSON.stringify(profile));
  return d.ok;
}

eq("8 steps", INTRO_STEPS, 8);

// --- v2 swipe cards: copy v2.1 word for word, pictures and the edge that stays in view
eq("screen 5 cards (copy v2.1)", INTRO_CARDS[5].map((c) => [c.title, c.line]), [
  ["Units", "Each unit is one big topic, like How AI learns."],
  ["Lessons", "Each lesson takes 6 to 8 minutes."],
  ["Try it", "Each lesson has a Try it part where you sort, guess or train."],
  ["Quick check", "Three quick questions, every answer explained, and you can retry."],
]);
eq("screen 6 cards (copy v2.1)", INTRO_CARDS[6].map((c) => [c.title, c.line]), [
  ["XP", "Get +10 XP for each lesson you finish and +25 XP for a whole unit. XP milestones unlock avatar extras and titles."],
  ["Day streak", "Finish a lesson on a day to count it, with one free skip each week if you miss a day."],
  ["Badges", "Badges start gray and light up when you earn them."],
]);
eq("screen 8 cards (copy v2.1)", INTRO_CARDS[8].map((c) => [c.title, c.line]), [
  ["Home", "Your next lesson, your streak and this week's project, all in one place."],
  ["Course map", "Tap Course to see every unit and lesson on one path."],
  ["Word vault", "Tap Words to find every AI word you've unlocked."],
  ["My builds", "Tap My builds to see what you've made, with your XP and streak."],
  ["Badges", "Tap your XP or streak at the top to see every badge."],
  ["Me", "Tap your avatar at the top to change your nickname, avatar or theme."],
]);
eq("card anchors match the design (shots-meta.json)", [5, 6, 8].map((k) => INTRO_CARDS[k as 5 | 6 | 8].map((c) => `${c.src.slice(7, -5)}:${c.anchor}`)), [
  ["s5-1-units:top", "s5-2-lessons:top", "s5-3-tryit:bottom", "s5-4-quick:bottom"],
  ["s6-1-xp:center", "s6-2-streak:top", "s6-3-badges:top"],
  ["s8-1-home:bottom", "s8-2-course:bottom", "s8-3-vault:bottom", "s8-4-builds:bottom", "s8-5-badges:top", "s8-6-me:top"],
]);
{
  // Every picture is in public/intro and is a 750 px wide WebP (VP8 / VP8L / VP8X header).
  const webpWidth = (b: Buffer) => {
    const kind = b.toString("ascii", 12, 16);
    if (kind === "VP8X") return 1 + b.readUIntLE(24, 3);
    if (kind === "VP8L") return 1 + (b.readUInt32LE(21) & 0x3fff);
    return b.readUInt16LE(26) & 0x3fff;
  };
  const srcs = [...INTRO_CARDS[5], ...INTRO_CARDS[6], ...INTRO_CARDS[8]].map((c) => c.src).concat(INTRO_MAP.src);
  const root = new URL("../../public", import.meta.url).pathname;
  eq("14 intro pictures, all in public/intro, all WebP 750 px wide", srcs.map((x) => existsSync(root + x) && readFileSync(root + x).toString("ascii", 8, 12) === "WEBP" && webpWidth(readFileSync(root + x))), Array(14).fill(750));
}
eq("card label for screen readers", [cardLabel(0, 4), cardLabel(5, 6)], ["Card 1 of 4", "Card 6 of 6"]);
eq("swipe: past 40 px moves one card, either way", [swipeTarget(1, 4, -41, 375), swipeTarget(1, 4, 41, 375)], [2, 0]);
eq("swipe: 40 px or less stays", [swipeTarget(1, 4, -40, 375), swipeTarget(1, 4, 12, 375)], [1, 1]);
eq("swipe: 20% of a narrow area is enough (150 px wide -> 30 px)", swipeTarget(0, 4, -31, 150), 1);
eq("swipe: no looping at either end", [swipeTarget(0, 4, 200, 375), swipeTarget(3, 4, -200, 375)], [0, 3]);

// --- Privacy "Back to the intro": only from the intro (memory), and only while the intro is due
{
  const ret = { path: "/" };
  eq("back to intro: opened from the intro, no age yet -> shown", showBackToIntro(ret, "ask", false), true);
  eq("back to intro: opened from a replay (age saved) -> shown", showBackToIntro(ret, "13-17", true), true);
  eq("back to intro: footer link / direct visit / reload (nothing in memory) -> hidden", [showBackToIntro(null, "ask", false), showBackToIntro(null, "13-17", true)], [false, false]);
  eq("back to intro: age saved, no replay -> hidden", showBackToIntro(ret, "25+", false), false);
  eq("back to intro: server render / first paint -> hidden", showBackToIntro(ret, "unknown", false), false);
}

// --- First visit -> intro
{
  const s = new FakeStorage();
  eq("first visit: page hidden, intro shows", load(s), { hidden: true, view: "intro" });
  eq("first visit on a lesson address: intro too", load(s, "/lessons/rules-vs-learning").view, "intro");
  eq("first visit: /privacy and /about still readable", [load(s, "/privacy"), load(s, "/about")].map((x) => x.view), ["none", "none"]);
  eq("first visit: nothing written by loading", s.writes, 0);
  eq("server render: unknown (nothing shown yet)", entryView({ age: "unknown", hasOtherData: false, changing: false, replaying: false, pathname: "/" }), "unknown");
}

// --- Finished -> Home on reload, never the intro again
{
  const s = new FakeStorage();
  eq("finish: saves", finish(s, "13-17", { nickname: "Nova", avatar: "owl" }), true);
  eq("finish: age + profile saved on this device", [s.getItem(AGE_KEY), readProfile(s.getItem(PROFILE_KEY))], ["13-17", { nickname: "Nova", avatar: "owl" }]);
  eq("reload after finishing: page shows, no intro", load(s), { hidden: false, view: "none" });
  eq("reload after finishing on a lesson: no intro", load(s, "/lessons/rules-vs-learning").view, "none");
  const t = new FakeStorage();
  finish(t, "25+", {});
  eq("finish with nickname and avatar skipped: only the age is saved", [...t.m.keys()], [AGE_KEY]);
  eq("…and reload shows the page", load(t).view, "none");
}

// --- Under 13 -> stop, nothing saved
{
  const s = new FakeStorage();
  const d = saveAge(s, "under-13");
  forgetEverything(s, new FakeStorage());
  eq("under 13: refused", d, { ok: false, reason: "under-13" });
  eq("under 13: nothing written at all", [s.writes, s.m.size], [0, 0]);
  eq("under 13: reload asks again (intro)", load(s).view, "intro");
}
{
  // Replay intro on Me, then Under 13: everything the app saved here goes (local + session).
  const s = new FakeStorage();
  const session = new FakeStorage();
  finish(s, "13-17", { nickname: "Nova" });
  s.setItem(LESSONS_DONE_KEY, "[1,2]");
  session.setItem("ai-academy:lesson-end-shown", "1");
  s.setItem("other-site", "keep");
  eq("replay: intro shows even with an age saved", load(s, "/me", { replaying: true }).view, "intro");
  eq("replay: /privacy and /about still readable (QA fix 1)", [load(s, "/privacy", { replaying: true }).view, load(s, "/about", { replaying: true }).view, load(s, "/privacy/x", { replaying: true }).view], ["none", "none", "none"]);
  eq("replay ended (Back on screen 1): page shows again", load(s, "/me", { replaying: false }).view, "none");
  saveAge(s, "under-13");
  forgetEverything(s, session);
  eq("replay then under 13: all app data removed, other sites kept", [[...s.m.keys()], session.m.size], [["other-site"], 0]);
}

// --- Old brackets
{
  for (const [old, want] of [["13-15", "13-17"], ["16-17", "13-17"]] as const) {
    const s = new FakeStorage();
    s.setItem(AGE_KEY, old);
    s.setItem(LESSONS_DONE_KEY, "[1]");
    eq(`old ${old}: read as ${want}`, readSavedAge(s), want);
    eq(`old ${old}: page shows, no intro, not asked again`, load(s), { hidden: false, view: "none" });
    eq(`old ${old}: rewritten as ${want} before paint`, s.getItem(AGE_KEY), want);
    eq(`old ${old}: Me shows "${AGE_LABEL[want]}"`, ageLabel(readSavedAge(s)), "13 to 17");
  }
  const s = new FakeStorage();
  s.setItem(AGE_KEY, "18+");
  eq("old 18+: kept (13 or older), not asked again by surprise", load(s), { hidden: false, view: "none" });
  eq("old 18+: stored value untouched", s.getItem(AGE_KEY), "18+");
  eq('old 18+: Me age row shows "Not set" (ageLabel null)', ageLabel(readSavedAge(s)), null);
  eq("old 18+: picking 18 to 24 on Me replaces it", [saveAge(s, "18-24").ok, ageLabel(readSavedAge(s))], [true, "18 to 24"]);
  eq("migrateSavedAge: 16-17 rewritten, others not", (() => {
    const a = new FakeStorage(); a.setItem(AGE_KEY, "16-17");
    const b = new FakeStorage(); b.setItem(AGE_KEY, "18+");
    const c = new FakeStorage(); c.setItem(AGE_KEY, "toString");
    return [migrateSavedAge(a), a.getItem(AGE_KEY), migrateSavedAge(b), b.getItem(AGE_KEY), migrateSavedAge(c), readSavedAge(c)];
  })(), [true, "13-17", false, "18+", false, null]);
  const j = new FakeStorage();
  j.setItem(AGE_KEY, "toString");
  eq("junk saved value: asks (intro on a fresh device)", load(j).view, "intro");
  eq("labels: new brackets", AGE_LABEL, { "13-17": "13 to 17", "18-24": "18 to 24", "25+": "25 or older" });
}

// --- Existing learners skip the intro; XP, badges and streak unchanged
{
  const s = new FakeStorage();
  const rewards = JSON.stringify({ points: { lesson: [1, 2] }, badges: ["first-lesson"], streak: { count: 3, last: "2026-12-06", skips: 1 } });
  s.setItem(AGE_KEY, "16-17");
  s.setItem(LESSONS_DONE_KEY, "[1,2]");
  s.setItem(REWARDS_KEY, rewards);
  s.setItem(PROFILE_KEY, '{"nickname":"Nova","avatar":"owl"}');
  const before = new Map(s.m);
  eq("existing learner: lands on the page, no intro", load(s), { hidden: false, view: "none" });
  eq("existing learner: rewards (XP, badges, streak), lessons and profile unchanged", [s.getItem(REWARDS_KEY), s.getItem(LESSONS_DONE_KEY), s.getItem(PROFILE_KEY)], [before.get(REWARDS_KEY), before.get(LESSONS_DONE_KEY), before.get(PROFILE_KEY)]);
  eq("existing learner: only the age key was touched", [...s.m.keys()].filter((k) => s.getItem(k) !== before.get(k)), [AGE_KEY]);
}
{
  // Saved progress but no age answer (e.g. Change, then reload): just the age question, not the intro.
  const s = new FakeStorage();
  s.setItem(LESSONS_DONE_KEY, "[1]");
  eq("progress but no age: age question only", load(s).view, "age");
  eq("Change pressed: age question only", load(new FakeStorage(), "/", { changing: true }).view, "age");
  eq("hasOtherAppData: other sites' keys don't count", (() => { const t = new FakeStorage(); t.setItem("other", "x"); t.setItem(AGE_KEY, "13-17"); return hasOtherAppData(t); })(), false);
}

// --- Nickname screen
eq("nickname: empty is fine (no name)", [nicknameError(""), nicknameError("   "), nicknameFromField("   ")], ["", "", undefined]);
eq("nickname: too long", nicknameError("Nova the robot builder"), "Keep it to 20 characters or fewer.");
eq("nickname: other characters", nicknameError("Nova!!"), "Use letters, numbers and spaces only.");
eq("nickname: kept cleaned", [nicknameError("  Nova  Star "), nicknameFromField("  Nova  Star ")], ["", "Nova Star"]);
eq("nickname: invalid is never kept", nicknameFromField("Nova!"), undefined);

console.log(fails ? `\n${fails} FAILED` : "\nAll onboarding tests passed.");
process.exit(fails ? 1 : 0);
