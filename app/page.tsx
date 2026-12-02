import Link from "next/link";
import { ArrowRight, Clock, Crown } from "lucide-react";
import { getAllProjects } from "@/lib/projects";
import { Badge } from "@/components/ui/badge";
import { CardCheck, CardStatus, ProgressSummary, UnitProgress } from "@/components/progress/lock";
import { ContinueButton, type CourseLesson } from "@/components/progress/continue";
import { NewTag, NewThisWeekBanner } from "@/components/progress/new-this-week";
import { RewardsLine } from "@/components/rewards/rewards-line";
import { allBadges } from "@/lib/rewards";
import { getVaultWords } from "@/lib/glossary";
import { BookOpen } from "lucide-react";
import { getUnit, getUnits, p1Redirect, unitHref } from "@/lib/units";
import { neededFor } from "@/lib/locks";
import { getAllLessons } from "@/lib/lessons";
import { P1_KEY } from "@/lib/progress";

export default function HomePage() {
  const lessons = getAllLessons();
  const units = getUnits();
  // Project 1 now lives in unit 3's lessons when they exist; its old page redirects there.
  const p1Moved = p1Redirect() !== null;
  const projects = getAllProjects().filter((p) => !(p1Moved && p.slug.startsWith("p1-")));
  const p1 = projects.find((p) => p.slug.startsWith("p1-") && p.tester);
  const anyPremium = units.some((u) => u.premium);
  // Course order: visible units in order, each unit's lessons in order.
  const course: CourseLesson[] = units.flatMap((u) =>
    lessons.filter((l) => l.unit === u.unit).map((l) => ({ n: l.order, label: l.label, title: l.title, slug: l.slug, chain: neededFor(l.requires).map((c) => c.n) }))
  );
  const vaultCount = getVaultWords().length;

  return (
    <>
      <section className="max-w-[var(--measure)]">
        <Badge variant="progress">{anyPremium ? "Everything is free during the beta" : "Free lessons"}</Badge>
        <h1 className="mt-4 text-2xl font-extrabold sm:text-3xl">
          Understand AI by <span className="text-primary">trying it.</span>
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Short lessons that start with something to do, not a wall of text. About 5 minutes each.
        </p>
        <NewThisWeekBanner units={units.map((u) => ({ unit: u.unit, title: u.title, releaseOn: u.releaseOn, href: `#unit-${u.unit}-title` }))} />
        <ContinueButton course={course} />
        <ProgressSummary
          lessons={lessons.map((l) => l.order)}
          project={p1 ? { label: `Project ${p1.order}`, storageKey: P1_KEY, doneCount: p1.done.length } : undefined}
        />
        <RewardsLine badges={allBadges(units.map((u) => ({ unit: u.unit, lessons: u.lessons })))} />
        {vaultCount > 0 && (
          <p className="mt-3">
            <Link href="/vault" className="inline-flex min-h-11 items-center gap-2 rounded-sm font-bold text-brand-ink underline underline-offset-4 hover:no-underline">
              <BookOpen aria-hidden="true" className="size-4" /> Word vault: all {vaultCount} AI words from the lessons
            </Link>
          </p>
        )}
      </section>

      <div id="course" className="scroll-mt-20">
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
                      <a href={`#unit-${n}-title`} className="font-bold text-brand-ink underline underline-offset-2">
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
