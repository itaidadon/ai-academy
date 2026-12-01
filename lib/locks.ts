// Server side of lesson locks: turns a "requires" list into the full ordered list of lessons to finish.
import { getAllLessons, getEveryLesson, getRequiresMap } from "./lessons";
import { getAllProjects } from "./projects";
import { fullChain } from "./progress";

export type ChainLesson = { n: number; slug: string; title: string };

/** Every lesson needed first (direct and indirect), in order, with what the lock screen links to. */
export function chainFor(requires: number[]): ChainLesson[] {
  const lessons = getEveryLesson();
  return fullChain(requires, getRequiresMap()).flatMap((n) => {
    const l = lessons.find((x) => x.order === n);
    return l ? [{ n, slug: l.slug, title: l.title }] : [];
  });
}

/** Where the "Next" button at the bottom of a lesson goes: the next lesson, or after the last one, the first project. */
export function nextAfter(order: number): { href: string; label: string; chain: number[] } | null {
  const map = getRequiresMap();
  const next = getAllLessons().find((l) => l.order > order);
  if (next) return { href: `/lessons/${next.slug}`, label: `Next: Lesson ${next.order} · ${next.title}`, chain: fullChain(next.requires, map) };
  const p = getAllProjects()[0];
  if (p) return { href: `/projects/${p.slug}`, label: `Next: Project ${p.order} · ${p.title}`, chain: fullChain(p.requires, map) };
  return null;
}
