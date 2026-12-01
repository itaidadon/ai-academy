// Weekly unit release (releaseOn), with a fake clock.
// Run: node --experimental-strip-types scripts/tests/release.test.ts
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { daysBetween, isNewThisWeek, isReleased, pacificDate } from "../../lib/release.ts";

let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : `\n     got  ${JSON.stringify(got)}\n     want ${JSON.stringify(want)}`}`);
};

// --- Pacific date (fake clock: fixed instants)
eq("PT: 07:59 UTC on Dec 8 is still Dec 7 in California (winter, UTC-8)", pacificDate(new Date("2026-12-08T07:59:00Z")), "2026-12-07");
eq("PT: 08:00 UTC on Dec 8 is Dec 8 in California", pacificDate(new Date("2026-12-08T08:00:00Z")), "2026-12-08");
eq("PT: summer time (UTC-7): 06:59 UTC Jul 1 is Jun 30", pacificDate(new Date("2026-07-01T06:59:00Z")), "2026-06-30");
eq("days between", [daysBetween("2026-12-08", "2026-12-15"), daysBetween("2026-12-31", "2027-01-01"), daysBetween("2026-12-08", "2026-12-07")], [7, 1, -1]);

// --- Released?
eq("released: no date = always", isReleased(null, "2026-12-01"), true);
eq("released: future date = hidden", isReleased("2026-12-08", "2026-12-07"), false);
eq("released: today = shows", isReleased("2026-12-08", "2026-12-08"), true);
eq("released: past = shows", isReleased("2026-12-08", "2027-01-20"), true);

// --- New this week: release day + 6 days, then gone
eq("new: before release = no", isNewThisWeek("2026-12-08", "2026-12-07"), false);
eq("new: release day = yes", isNewThisWeek("2026-12-08", "2026-12-08"), true);
eq("new: day 6 (Dec 14) = yes", isNewThisWeek("2026-12-08", "2026-12-14"), true);
eq("new: day 7 (Dec 15) = gone", isNewThisWeek("2026-12-08", "2026-12-15"), false);
eq("new: no date = never", isNewThisWeek(null, "2026-12-08"), false);

// --- The build leaves an unreleased unit out entirely (fake "today" via AI_ACADEMY_TODAY)
const root = new URL("../../", import.meta.url).pathname;
const fx = `${root}content-fixtures`;
const read = (f: string) => JSON.parse(fs.readFileSync(`${root}lib/${f}`, "utf8"));
const build = (today: string | null, unit4: string | null) => {
  fs.rmSync(fx, { recursive: true, force: true });
  if (unit4) {
    fs.mkdirSync(`${fx}/units`, { recursive: true });
    fs.writeFileSync(`${fx}/units/unit-4.md`, unit4);
  }
  try {
    execFileSync("node", ["scripts/build-lessons.mjs"], { cwd: root, env: { ...process.env, AI_ACADEMY_FIXTURES: unit4 ? "1" : "", AI_ACADEMY_TODAY: today ?? "" }, stdio: "pipe" });
    return "";
  } catch (e) {
    return String((e as { stderr?: Buffer }).stderr ?? e);
  } finally {
    fs.rmSync(fx, { recursive: true, force: true });
  }
};
const real4 = fs.readFileSync(`${root}content/units/unit-4.md`, "utf8").replace(/^draft:.*\n/m, "").replace(/^releaseOn:.*\n/m, "");
const with4 = (extra: string) => real4.replace(/^unit: 4\n/m, `unit: 4\n${extra}`);
type L = { order: number; unit: number | null };
type U = { unit: number; releaseOn: string | null };
type Wd = { unit: number };
{
  eq("future date: build works", build("2026-12-07", with4("releaseOn: 2026-12-08\n")), "");
  const lessons: L[] = read("lessons.generated.json");
  eq("future date: unit 4 isn't in the units", (read("units.generated.json") as U[]).some((u) => u.unit === 4), false);
  eq("future date: unit 4's lessons aren't built at all (no pages, no text)", lessons.filter((l) => l.order >= 21 && l.order <= 26).length, 0);
  eq("future date: no unit 4 words in the vault", (read("glossary.generated.json") as Wd[]).some((w) => w.unit === 4), false);
  const text = fs.readFileSync(`${root}lib/lessons.generated.json`, "utf8") + fs.readFileSync(`${root}lib/units.generated.json`, "utf8") + fs.readFileSync(`${root}lib/glossary.generated.json`, "utf8");
  eq("future date: none of unit 4's text is in the built files", text.includes("Build with ChatGPT") || text.includes("Would you rather"), false);
}
{
  eq("release day: build works", build("2026-12-08", with4("releaseOn: 2026-12-08\n")), "");
  const units: U[] = read("units.generated.json");
  eq("release day: unit 4 shows, with its date", units.find((u) => u.unit === 4)?.releaseOn, "2026-12-08");
  eq("release day: 6 lessons", (read("lessons.generated.json") as L[]).filter((l) => l.order >= 21 && l.order <= 26).length, 6);
}
{
  eq('quoted date works too ("2026-12-08")', build("2026-12-09", with4('releaseOn: "2026-12-08"\n')), "");
  eq("a week later: still built", (read("units.generated.json") as U[]).some((u) => u.unit === 4), true);
}
{
  eq("draft wins over a past date (stays hidden)", build("2026-12-09", with4("draft: true\nreleaseOn: 2026-12-08\n")), "");
  eq("draft + date: not in the units", (read("units.generated.json") as U[]).some((u) => u.unit === 4), false);
}
{
  const err = build("2026-12-09", with4("releaseOn: next tuesday\n"));
  eq("a bad date stops the build", err.includes('"releaseOn" must be a date like 2026-12-08'), true);
}
eq("normal build again", build(null, null), "");
console.log(fails ? `\n${fails} failed` : "\nAll release tests passed");
process.exit(fails ? 1 : 0);
