// Weekly unit release dates (unit files: `releaseOn: YYYY-MM-DD`, Pacific time). Pure, so it can be tested.
// The build leaves a unit out until its date (scripts/release.mjs does the same sum); a daily
// scheduled rebuild publishes it. The browser only decides the "New this week" banner.

const PACIFIC = "America/Los_Angeles";

/** Today's date in Pacific time, as YYYY-MM-DD. */
export function pacificDate(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: PACIFIC, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** Whole days from date a to date b (both YYYY-MM-DD). */
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

export const isReleased = (releaseOn: string | null, today: string): boolean => !releaseOn || daysBetween(releaseOn, today) >= 0;

/** "New this week": from the release day through the 6 days after it (7 days in all). */
export const NEW_DAYS = 7;
export function isNewThisWeek(releaseOn: string | null, today: string): boolean {
  if (!releaseOn) return false;
  const d = daysBetween(releaseOn, today);
  return d >= 0 && d < NEW_DAYS;
}
