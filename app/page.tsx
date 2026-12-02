import Link from "next/link";
import { ArrowRight, Clock, Crown } from "lucide-react";
import { getAllProjects } from "@/lib/projects";
import { Badge } from "@/components/ui/badge";
import { CardCheck, CardStatus, UnitProgress } from "@/components/progress/lock";
import type { CourseLesson } from "@/lib/progress";
import { UpNext, type UpNextLesson } from "@/components/home/up-next";
import { StreakCard } from "@/components/home/streak-card";
import { HomeTiles } from "@/components/home/home-tiles";
import { NewTag, NewThisWeekBanner } from "@/components/progress/new-this-week";
import { allBadges } from "@/lib/rewards";
import { getVaultWords } from "@/lib/glossary";
import { getUnit, getUnits, p1Redirect, unitHref } from "@/lib/units";
import { neededFor } from "@/lib/locks";
import { getAllLessons } from "@/lib/lessons";

export default function HomePage() {
  const lessons = getAllLessons();
  const units = getUnits();
  // Project 1 now lives in unit 3's lessons when they exist; its old page redirects there.
  const p1Moved = p1Redirect() !== null;
  const projects = getAllProjects().filter((p) => !(p1Moved && p.slug.startsWith("p1-")));
  // Course order: visible units in order, each unit's lessons in order.
  const course: CourseLesson[] = units.flatMap((u) =>
    lessons.filter((l) => l.unit === u.unit).map((l) => ({ n: l.order, label: l.label, title: l.title, slug: l.slug, chain: neededFor(l.requires).map((c) => c.n) }))
  );
  const vaultLessons = getVaultWords().map((w) => w.lesson);
  const badges = allBadges(units.map((u) => ({ unit: u.unit, lessons: u.lessons })));
  const upNext: UpNextLesson[] = course.map((c) => {
    const l = lessons.find((x) => x.order === c.n)!;
    return { ...c, unit: l.unit ?? 0, minutes: l.minutes, summary: l.summary ?? "" };
  });
  const minutes = lessons.map((l) => l.minutes);
  const [minMinutes, maxMinutes] = [Math.min(...minutes), Math.max(...minutes)];
  // Weekly Project Lab: the newest premium unit on the site (its lessons are the week's build).
  const lab = [...units].reverse().find((u) => u.premium);
  const labLessons = lab ? lessons.filter((l) => l.unit === lab.unit) : [];
  const labFirst = labLessons[0];
  const labMin = Math.min(...labLessons.map((l) => l.minutes));
  const labMax = Math.max(...labLessons.map((l) => l.minutes));

  return (
    <>
      <div className="mx-auto flex max-w-2xl flex-col gap-5">
        <section aria-labelledby="home-title">
          <h1 id="home-title" className="text-[32px] font-extrabold leading-[1.1] sm:text-[40px]">
            Understand AI by <span className="text-primary">trying it.</span>
          </h1>
          <p className="mt-3 text-lg text-muted-foreground">
            Short lessons that start with something to do, not a wall of text. {minMinutes} to {maxMinutes} minutes each.
          </p>
        </section>
        <UpNext course={upNext} mapHref="#course" />
        <StreakCard />
        <NewThisWeekBanner units={units.map((u) => ({ unit: u.unit, title: u.title, releaseOn: u.releaseOn, href: `#unit-${u.unit}-title` }))} />
        {lab && labFirst && (
          <section aria-labelledby="lab-title" className="rounded-lg border-2 border-gold bg-card p-4 shadow-card sm:p-6">
            <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-muted-foreground">Weekly Project Lab</p>
            <Badge variant="premium" className="mt-2">
              <Crown aria-hidden="true" className="size-3.5" /> Premium · free in beta
            </Badge>
            <h2 id="lab-title" className="mt-2 text-[21px] font-bold leading-7">
              Unit {lab.unit}: {lab.title}
            </h2>
            {lab.blurb && <p className="mt-2 text-muted-foreground">{lab.blurb}</p>}
            <p className="mt-2 text-sm text-muted-foreground">
              {lab.lessons.length} lessons · {labMin === labMax ? labMin : `${labMin} to ${labMax}`} min each
            </p>
            <p className="mt-4">
              <Link
                href={`/lessons/${labFirst.slug}`}
                className="group inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-md border-[1.5px] border-line-strong bg-surface-raised px-5 font-bold hover:bg-muted"
              >
                Open the lab <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </p>
          </section>
        )}
        <HomeTiles wordLessons={vaultLessons} badgeIds={badges.map((b) => b.id)} />
      </div>

      <h2 className="mt-14 text-[26px] font-extrabold leading-8">The course</h2>
      <div id="course">
      {units.map((u) => {
        const mine = lessons.filter((l) => l.unit === u.unit);
        return (
          <section key={u.unit} aria-labelledby={`unit-${u.unit}-title`} className="mt-12">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-muted-foreground">Unit {u.unit}</p>
              <NewTag releaseOn={u.releaseOn} />
              {u.premium && (
                <Badge variant="premium">
                  <Crown aria-hidden="true" className="size-3.5" /> Premium · free in beta
                </Badge>
              )}
            </div>
            <h2 id={`unit-${u.unit}-title`} className="mt-1 text-xl font-bold sm:text-2xl">
              {u.title}
            </h2>
            {u.blurb && <p className="mt-1 max-w-[var(--measure)] text-muted-foreground">{u.blurb}</p>}
            {u.suggestedFirst.length > 0 && (
              <p className="mt-2 text-sm">
                Suggested first:{" "}
                {u.suggestedFirst.map((n, i) => {
                  const s = getUnit(n);
                  return (
                    <span key={n}>
                      {i > 0 && ", "}
                      <a href={`#unit-${n}-title`} className="inline-flex min-h-11 items-center font-bold text-brand-ink underline underline-offset-2">
                        Unit {n}
                        {s ? ` · ${s.title}` : ""}
                      </a>
                    </span>
                  );
                })}
                . You can start here too.
              </p>
            )}
            <UnitProgress lessons={u.lessons} />
            <ol className="mt-4 grid gap-4 sm:grid-cols-2">
              {mine.map((lesson) => (
                <li key={lesson.slug}>
                  <Link
                    href={`/lessons/${lesson.slug}`}
                    className="group flex h-full flex-col rounded-lg border bg-card p-4 shadow-card transition-colors hover:border-primary sm:p-6"
                  >
                    <span className="flex items-center gap-3 text-sm text-muted-foreground">
                      <span className="flex h-8 min-w-8 items-center justify-center rounded-pill bg-secondary px-2 font-bold text-secondary-foreground">
                        <span className="sr-only">Lesson </span>
                        {lesson.label}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock aria-hidden="true" className="size-4" />
                        {lesson.minutes} min
                      </span>
                      <CardCheck lesson={lesson.order} />
                    </span>
                    <span className="mt-3 font-display text-lg font-bold">{lesson.title}</span>
                    {lesson.summary && <span className="mt-1 text-muted-foreground">{lesson.summary}</span>}
                    <CardStatus lesson={lesson.order} chain={neededFor(lesson.requires)} cta="Start lesson" doneCta="Redo lesson" />
                  </Link>
                </li>
              ))}
            </ol>
            <p className="mt-3">
              <Link href={unitHref(u.unit)} className="inline-flex min-h-11 items-center gap-1 rounded-sm font-bold text-brand-ink underline underline-offset-4 hover:no-underline">
                Unit {u.unit} summary <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </p>
          </section>
        );
      })}
      </div>
      {units.length === 0 && <p className="mt-12 text-muted-foreground">No lessons yet.</p>}

      {projects.length > 0 && (
        <section aria-labelledby="projects-title" className="mt-12">
          <h2 id="projects-title" className="text-xl font-bold">Projects</h2>
          <p className="mt-1 text-muted-foreground">Longer, hands-on builds. Premium projects are free during the beta.</p>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2">
            {projects.map((p) => (
              <li key={p.slug}>
                <Link
                  href={`/projects/${p.slug}`}
                  className="group flex h-full flex-col rounded-lg border-2 border-gold bg-card p-4 shadow-card transition-colors hover:border-primary sm:p-6"
                >
                  <span className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                    {p.premium && (
                      <Badge variant="premium">
                        <Crown aria-hidden="true" className="size-3.5" /> Premium · free in beta
                      </Badge>
                    )}
                    <span className="flex items-center gap-1">
                      <Clock aria-hidden="true" className="size-4" /> {p.minutesLabel} min
                    </span>
                  </span>
                  <span className="mt-3 font-display text-lg font-bold">{p.title}</span>
                  <span className="mt-1 text-muted-foreground">{p.summary}</span>
                  <CardStatus chain={neededFor(p.requires)} cta="Start project" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
