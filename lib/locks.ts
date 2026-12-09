// Server side of lesson locks and the "Next" button.
import { getAllLessons, getEveryLesson, getRankMap, getRequiresMap } from "./lessons";
import { getAllProjects } from "./projects";
import { fullChain } from "./progress";
import { getUnit, getUnits, p1Redirect, unitHref } from "./units";

/** A lesson needed first: running number (for progress) and the label learners see ("1.2"). */
export type Needed = { n: number; label: string };
export type ChainLesson = Needed & { slug: string; title: string };
/** lesson: the running number of the lesson it links to (adults open units 3 and 4 early, Brief #34). */
export type NextLink = { href: string; label: string; chain: Needed[]; lesson?: number };

/** Every lesson needed first (direct and indirect), in order, with what the lock screen links to. */
export function chainFor(requires: number[]): ChainLesson[] {
  const lessons = getEveryLesson();
  return fullChain(requires, getRequiresMap(), getRankMap()).flatMap((n) => {
    const l = lessons.find((x) => x.order === n);
    return l ? [{ n, label: l.label, slug: l.slug, title: l.title }] : [];
  });
}

/** Same, without titles (home cards, Next notes). */
export const neededFor = (requires: number[]): Needed[] => chainFor(requires).map(({ n, label }) => ({ n, label }));

const lessonLink = (l: { slug: string; label: string; title: string; requires: number[]; order: number }): NextLink => ({
  href: `/lessons/${l.slug}`,
  lesson: l.order,
  label: `Next: Lesson ${l.label} · ${l.title}`,
  chain: neededFor(l.requires),
});

/** After a unit's summary: the next unit's first lesson; after the last unit, a project that's still its own page. */
export function nextAfterUnit(unit: number): NextLink | null {
  // The next unit in course order (by position, never by key).
  const units = getUnits();
  const nextUnit = units[units.findIndex((u) => u.unit === unit) + 1];
  const first = nextUnit && getAllLessons().find((l) => l.order === nextUnit.lessons[0]);
  if (first) return lessonLink(first);
  const p = p1Redirect() ? null : getAllProjects()[0];
  return p ? { href: `/projects/${p.slug}`, label: `Next: Project ${p.order} · ${p.title}`, chain: neededFor(p.requires) } : null;
}

/** Where the "Next" button at the bottom of a lesson goes: the next lesson in its unit, or the unit's summary. */
export function nextAfter(order: number): NextLink | null {
  const lesson = getAllLessons().find((l) => l.order === order);
  const unit = getUnit(lesson?.unit);
  if (!lesson || !unit) return null;
  const i = unit.lessons.indexOf(order);
  const nextN = unit.lessons[i + 1];
  const next = nextN !== undefined ? getAllLessons().find((l) => l.order === nextN) : undefined;
  if (next) return lessonLink(next);
  return { href: unitHref(unit.unit), label: `Next: Unit ${unit.position} summary · ${unit.title}`, chain: [] };
}
