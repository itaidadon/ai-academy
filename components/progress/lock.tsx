"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Lock } from "lucide-react";
import { useDoneLessons, useProjectStatus } from "@/lib/progress-client";
import { Progress } from "@/components/ui/progress";
import { missingLessons, needsLabel, thenList, type ProjectStatus } from "@/lib/progress";
import type { ChainLesson, Needed } from "@/lib/locks";


/**
 * Shows the lesson or project only when every lesson it needs is done (direct and indirect).
 * Otherwise a friendly screen lists what to finish first, in order, with links.
 * Nothing that needs no lessons is ever wrapped in this.
 */
export function LockGate({ chain, kind, children }: { chain: ChainLesson[]; kind: "lesson" | "project"; children: React.ReactNode }) {
  const done = useDoneLessons();
  const missing = done ? missingLessons(chain.map((c) => c.n), done) : null;

  if (missing === null) {
    // Server render and first paint: we don't know yet what's done on this device.
    return (
      <p role="status" className="text-muted-foreground">
        Checking your progress…
      </p>
    );
  }
  if (missing.length === 0) return <>{children}</>;

  const todo = missing.map((n) => chain.find((c) => c.n === n)!).filter(Boolean);
  const labels = todo.map((l) => l.label);
  return (
    <section aria-labelledby="locked-title" className="max-w-[calc(var(--measure)+3rem)] rounded-lg border-2 border-primary bg-card p-5 shadow-card sm:p-6">
      <p className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
        <Lock aria-hidden="true" className="size-4" /> Locked for now
      </p>
      <h2 id="locked-title" className="mt-2 text-xl font-bold">
        Finish {thenList(labels)} first
      </h2>
      <p className="mt-2">
        This {kind} builds on {missing.length === 1 ? "that lesson" : "those lessons"}. A lesson counts as finished when you get all its
        quiz questions right. You can retry as often as you like.
      </p>
      <ol className="mt-4 grid gap-2">
        {todo.map((l, i) => (
          <li key={l.slug}>
            <Link
              href={`/lessons/${l.slug}`}
              className="group flex min-h-11 items-center gap-3 rounded-md border bg-background px-4 py-2 font-semibold text-primary hover:border-primary"
            >
              <span className="text-sm text-muted-foreground">{i === 0 ? "Start with" : "Then"}</span>
              <span>
                Lesson {l.label}: {l.title}
              </span>
              <ArrowRight aria-hidden="true" className="ml-auto size-4 shrink-0 transition-transform group-hover:translate-x-1" />
            </Link>
          </li>
        ))}
      </ol>
      <p className="mt-4">
        <Link href="/" className="inline-flex min-h-11 items-center gap-1 rounded-sm font-bold text-brand-ink underline underline-offset-4 hover:no-underline">
          <ArrowLeft aria-hidden="true" className="size-4" /> Back to all lessons
        </Link>
      </p>
    </section>
  );
}

/** Renders its children only once every lesson in the chain is done (nothing while locked or unknown). */
export function OnlyWhenOpen({ chain, children }: { chain: number[]; children: React.ReactNode }) {
  const done = useDoneLessons();
  return done && missingLessons(chain, done).length === 0 ? <>{children}</> : null;
}

/** "Done" mark next to a lesson title, shown once the lesson's quiz is all right. */
export function DoneMark({ lesson, className }: { lesson: number; className?: string }) {
  const done = useDoneLessons();
  if (!done?.includes(lesson)) return null;
  return (
    <p className={className}>
      <span className="inline-flex items-center gap-1 rounded-pill bg-success-soft px-3 py-1 text-sm font-semibold text-success">
        <CheckCircle2 aria-hidden="true" className="size-4" /> Done
      </span>
    </p>
  );
}

/** Home list: a lock and "Needs lesson X", or the call to action ("Redo lesson" once done). */
/** Labels of the lessons in a chain that aren't done yet ("1.6", "2.1"). */
function missingLabels(chain: Needed[], done: readonly number[] | null): string[] {
  if (!done) return [];
  const m = missingLessons(chain.map((c) => c.n), done);
  return chain.filter((c) => m.includes(c.n)).map((c) => c.label);
}

export function CardStatus({ lesson, chain, cta, doneCta }: { lesson?: number; chain: Needed[]; cta: string; doneCta?: string }) {
  const done = useDoneLessons();
  const missing = missingLabels(chain, done);
  if (missing.length > 0) {
    return (
      <span className="mt-4 flex items-center gap-1 font-semibold text-muted-foreground">
        <Lock aria-hidden="true" className="size-4 shrink-0" /> Locked: {needsLabel(missing)}
      </span>
    );
  }
  const isDone = lesson !== undefined && !!done?.includes(lesson);
  return (
    <span className="mt-4 flex items-center gap-1 font-semibold text-primary">
      {isDone && doneCta ? doneCta : cta} <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-1" />
    </span>
  );
}

/** Home list: a big friendly check on finished lessons. Screen readers hear "Done". */
export function CardCheck({ lesson }: { lesson: number }) {
  const done = useDoneLessons();
  if (!done?.includes(lesson)) return null;
  return (
    <span className="ml-auto inline-flex items-center gap-1.5 rounded-pill bg-success-soft py-1 pl-1 pr-3 font-semibold text-success">
      <span className="flex size-6 items-center justify-center rounded-pill bg-success text-success-foreground">
        <Check aria-hidden="true" className="size-4" strokeWidth={3} />
      </span>
      Done
    </span>
  );
}

const STATUS_TEXT: Record<ProjectStatus, string> = { "not started": "not started", "in progress": "in progress", done: "done" };

/** Top of the home page: "4 of 12 lessons done", a progress bar, and project status. */
export function ProgressSummary({ lessons, project }: { lessons: number[]; project?: { label: string; storageKey: string; doneCount: number } }) {
  const done = useDoneLessons();
  const status = useProjectStatus(project?.storageKey ?? "", project?.doneCount ?? 0);
  const count = done ? lessons.filter((n) => done.includes(n)).length : 0;
  const total = lessons.length;
  return (
    <section aria-labelledby="progress-title" className="mt-8 max-w-[calc(var(--measure)+3rem)] rounded-lg border bg-card p-4 shadow-card sm:p-5">
      <h2 id="progress-title" className="sr-only">Your progress</h2>
      <p className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="font-display text-lg font-bold">
          {done ? `${count} of ${total} lessons done` : `${total} lessons`}
        </span>
        {project && done && status && (
          <span className="text-sm text-muted-foreground">
            {project.label}: <strong className="font-semibold text-foreground">{STATUS_TEXT[status]}</strong>
          </span>
        )}
      </p>
      <Progress value={total ? (count / total) * 100 : 0} label={`Lessons done: ${count} of ${total}`} className="mt-3" />
      <p className="mt-2 text-sm text-muted-foreground">Saved on this device only.</p>
    </section>
  );
}

/** Under a unit's title on the home page: "3 of 8 done" and a small bar. */
export function UnitProgress({ lessons }: { lessons: number[] }) {
  const done = useDoneLessons();
  const count = done ? lessons.filter((n) => done.includes(n)).length : 0;
  const total = lessons.length;
  return (
    <div className="mt-1 flex max-w-sm flex-col gap-2">
      <Progress value={total ? (count / total) * 100 : 0} label={`Lessons done in this unit: ${count} of ${total}`} />
      <span className="shrink-0 text-[13px] font-bold tabular-nums text-muted-foreground">{done ? `${count} of ${total} done` : `${total} lessons`}</span>
    </div>
  );
}

/**
 * Bottom of every lesson: a big "Next" button to the next lesson in order (after the last lesson,
 * the first project), plus a small "All lessons" link. If the next one is locked, the button still
 * shows, with a short note under it; the link opens the usual lock screen.
 */
export function NextNav({ href, label, chain }: { href: string; label: string; chain: Needed[] }) {
  const done = useDoneLessons();
  const missing = missingLabels(chain, done);
  const noteId = React.useId();
  return (
    <nav aria-label="Next" className="max-w-[calc(var(--measure)+3rem)] border-t pt-6">
      <div className="flex flex-wrap items-start gap-x-5 gap-y-3">
        <div className="max-w-full">
          <Link
            href={href}
            aria-describedby={missing.length > 0 ? noteId : undefined}
            className="group inline-flex min-h-11 max-w-full items-center gap-2 rounded-md bg-primary px-5 py-2.5 font-bold text-primary-foreground shadow-glow-brand hover:bg-primary/90"
          >
            <span>{label}</span>
            <ArrowRight aria-hidden="true" className="size-4 shrink-0 transition-transform group-hover:translate-x-1" />
          </Link>
          {missing.length > 0 && (
            <p id={noteId} className="mt-2 flex items-center gap-1 text-sm text-muted-foreground">
              <Lock aria-hidden="true" className="size-4 shrink-0" /> {needsLabel(missing)} first
            </p>
          )}
        </div>
        <Link href="/" className="inline-flex min-h-11 items-center gap-1 rounded-sm font-bold text-brand-ink underline underline-offset-4 hover:no-underline">
          <ArrowLeft aria-hidden="true" className="size-4" /> All lessons
        </Link>
      </div>
    </nav>
  );
}
