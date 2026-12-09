"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, Clock, Route } from "lucide-react";
import { useLockView } from "@/lib/audience-client";
import { nextUp, type CourseLesson } from "@/lib/progress";
import { Progress } from "@/components/ui/progress";

/** unit: the number learners see (its position), not the key. */
export type UpNextLesson = CourseLesson & { unit: number; minutes: number; summary: string };

const primary =
  "group flex min-h-12 w-full items-center justify-center gap-2 rounded-md border-[1.5px] border-primary bg-primary px-5 py-2.5 text-center font-bold text-primary-foreground shadow-glow-brand hover:bg-primary/90";

/**
 * Home: the one next step. "Start: 1.1 …" on a fresh device, "Continue: 1.5 …" after that (same
 * rule as before: the first lesson in course order that isn't done or locked). When everything is
 * done, it points to the Word vault.
 */
export function UpNext({ course, mapHref }: { course: UpNextLesson[]; mapHref: string }) {
  // Same lock rule as the lessons: adults open units 3 and 4 early (Brief #34).
  const view = useLockView();
  const done = view?.done ?? null;
  const total = course.length;
  const count = done ? course.filter((l) => done.includes(l.n)).length : 0;
  const next = view ? (nextUp(course.map((l) => ({ ...l, chain: view.chainOf(l.n, l.chain) })), view.done) as UpNextLesson | null) : null;
  const started = !!done && course.some((l) => done.includes(l.n));
  const allDone = !!done && total > 0 && count === total;

  return (
    <section aria-labelledby="up-next-title" className="rounded-lg border bg-card p-4 shadow-card sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 id="up-next-title" className="font-sans text-[13px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
          {allDone ? "All done" : next ? `Up next · Unit ${next.unit}` : "Up next"}
        </h2>
        <p className="text-[13px] font-bold tabular-nums text-muted-foreground">{done ? `${count} of ${total} lessons done` : `${total} lessons`}</p>
      </div>

      {!done ? (
        // Keeps the space while the page reads this device's progress.
        <div aria-hidden="true" className="min-h-[200px]" />
      ) : next ? (
        <>
          <div className="mt-3 flex items-center gap-3">
            <span aria-hidden="true" className="flex size-14 shrink-0 items-center justify-center rounded-pill bg-primary font-extrabold text-primary-foreground shadow-glow-brand">
              {next.label}
            </span>
            <div>
              <p className="font-display text-[21px] font-bold leading-7">{next.title}</p>
              <p className="flex items-center gap-1 text-sm text-muted-foreground">
                <Clock aria-hidden="true" className="size-3.5" /> {next.minutes} min · +10 XP
              </p>
            </div>
          </div>
          {next.summary && <p className="mt-3 text-muted-foreground">{next.summary}</p>}
          <p className="mt-4">
            <Link href={`/lessons/${next.slug}`} className={primary}>
              <span>
                {started ? "Continue" : "Start"}: {next.label} {next.title}
              </span>
              <ArrowRight aria-hidden="true" className="size-4 shrink-0 transition-transform group-hover:translate-x-1" />
            </Link>
          </p>
        </>
      ) : allDone ? (
        <>
          <p className="mt-3 font-display text-[21px] font-bold leading-7">You finished every lesson.</p>
          <p className="mt-4">
            <Link href="/vault" className={primary}>
              <BookOpen aria-hidden="true" className="size-4 shrink-0" />
              <span>You finished every lesson! Visit your Word vault</span>
              <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
            </Link>
          </p>
        </>
      ) : null}

      <Progress value={total ? (count / total) * 100 : 0} label={`Lessons done: ${count} of ${total}`} className="mt-4" />
      <p className="mt-3">
        <Link href={mapHref} className="inline-flex min-h-11 items-center gap-2 rounded-sm font-bold text-brand-ink underline underline-offset-4 hover:no-underline">
          <Route aria-hidden="true" className="size-4" /> See the course map
        </Link>
      </p>
    </section>
  );
}
