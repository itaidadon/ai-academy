// Release dates at build time: a unit with `releaseOn` in the future (Pacific time) is left out of
// the build entirely, so none of its text is in the public files. Same sums as lib/release.ts.
// Tests set AI_ACADEMY_TODAY=YYYY-MM-DD to fake the date.
export function pacificToday() {
  const fake = process.env.AI_ACADEMY_TODAY;
  if (fake) return fake;
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

/** YAML turns an unquoted 2026-12-08 into a Date; accept that or the text. null if missing. */
export function readReleaseOn(v) {
  if (v === undefined || v === null) return null;
  if (v instanceof Date && !Number.isNaN(v.getTime())) return v.toISOString().slice(0, 10);
  if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`))) return v;
  return undefined; // invalid
}

export const isReleased = (releaseOn, today) => !releaseOn || releaseOn <= today;
