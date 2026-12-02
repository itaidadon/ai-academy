"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Check, Clock, ExternalLink, Lock, ShieldCheck } from "lucide-react";
import type { LabSteps } from "@/lib/lessons";
import type { Needed } from "@/lib/locks";
import { useDoneLessons } from "@/lib/progress-client";
import { needsLabel } from "@/lib/progress";
import { CopyButton } from "@/components/project/copy-button";
import { cn } from "@/lib/utils";

export type LabLesson = { n: number; label: string; title: string; slug: string; minutes: number; chain: Needed[]; lab: LabSteps | null };

/** Our own HTML from the content build: only <strong> and <code> survive there (scripts/lab.mjs). */
const Html = ({ html, className }: { html: string; className?: string }) => <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;

/**
 * Weekly Project Lab: one unit's "build it for real" steps, a lesson at a time. Shows the learner's
 * own progress (done, locked) but saves nothing new. Locked lessons keep their steps hidden, like the lesson page.
 */
export function ProjectLab({ lessons }: { lessons: LabLesson[] }) {
  const done = useDoneLessons();
  const missingFor = (l: LabLesson) => (done ? l.chain.filter((c) => !done.includes(c.n)).map((c) => c.label) : []);
  // Start on the first lesson not done yet (or the first one).
  const firstOpen = done ? lessons.find((l) => !done.includes(l.n)) ?? lessons[0] : lessons[0];
  const [picked, setPicked] = React.useState<number | null>(null);
  const cur = lessons.find((l) => l.n === picked) ?? firstOpen;
  const idx = lessons.indexOf(cur);
  const missing = missingFor(cur);
  const isDone = !!done?.includes(cur.n);
  const quizHref = `/lessons/${cur.slug}#quiz-title`;

  return (
    <>
      <nav aria-label="Lessons in this lab" className="mt-5">
        <ul className="flex flex-wrap gap-2">
          {lessons.map((l) => {
            const on = l.n === cur.n;
            const d = !!done?.includes(l.n);
            return (
              <li key={l.n}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => setPicked(l.n)}
                  className={cn(
                    "flex size-12 items-center justify-center rounded-pill text-[15px] font-extrabold",
                    on ? "bg-primary text-primary-foreground shadow-glow-brand" : d ? "border-2 border-primary bg-brand-soft text-brand-ink" : "border-2 border-line-strong bg-card"
                  )}
                >
                  <span className="sr-only">Lesson </span>
                  {l.label}
                  {d && <span className="sr-only"> (done)</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <section aria-labelledby="lab-lesson-title" className="mt-4 rounded-lg border bg-card p-4 shadow-card sm:p-6">
        <p className="flex flex-wrap items-center justify-between gap-2 text-[13px] font-semibold text-muted-foreground">
          <span className="flex items-center gap-1">
            {cur.label} · <Clock aria-hidden="true" className="size-3.5" /> {cur.minutes} min · +10 XP
          </span>
          <span>
            Lesson {idx + 1} of {lessons.length}
          </span>
        </p>
        <h2 id="lab-lesson-title" className="mt-1 text-[24px] font-extrabold leading-8">
          {cur.title}
        </h2>
        {isDone && (
          <p className="mt-2 inline-flex items-center gap-1 rounded-pill bg-success-soft px-3 py-1 text-sm font-bold text-success">
            <Check aria-hidden="true" className="size-4" /> Done
          </p>
        )}

        {missing.length > 0 ? (
          <div className="mt-4 rounded-md border-[1.5px] border-dashed border-line-strong bg-surface-sunken p-4">
            <p className="flex items-center gap-2 font-bold">
              <Lock aria-hidden="true" className="size-4" /> Locked: {needsLabel(missing)}
            </p>
            <p className="mt-1 text-muted-foreground">The steps open when you&apos;ve finished {missing.length === 1 ? "that lesson" : "those lessons"}.</p>
            <Link href={`/lessons/${cur.slug}`} className="mt-2 inline-flex min-h-11 items-center gap-1 font-bold text-brand-ink underline underline-offset-4 hover:no-underline">
              See what to do first <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        ) : cur.lab ? (
          <LabBody lab={cur.lab} />
        ) : (
          <p className="mt-4">
            The steps for this lesson are on its page.{" "}
            <Link href={`/lessons/${cur.slug}`} className="inline-flex min-h-11 items-center gap-1 font-bold text-brand-ink underline underline-offset-4 hover:no-underline">
              Open lesson {cur.label} <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </p>
        )}
      </section>

      {missing.length === 0 && cur.lab?.beforeYouStart.length ? (
        <section aria-labelledby="lab-safety-title" className="mt-4 rounded-lg border-2 border-gold bg-progress-soft p-4 sm:p-6">
          <h2 id="lab-safety-title" className="flex items-center gap-2 font-sans text-base font-bold">
            <ShieldCheck aria-hidden="true" className="size-5 text-gold" /> Before you start
          </h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {cur.lab.beforeYouStart.map((line, i) => (
              <li key={i}>
                <Html html={line} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {missing.length === 0 && (
        <div className="mt-6 flex flex-col items-center gap-1">
          <Link
            href={quizHref}
            className="group flex min-h-12 w-full items-center justify-center gap-2 rounded-md border-[1.5px] border-primary bg-primary px-5 font-bold text-primary-foreground shadow-glow-brand hover:bg-primary/90"
          >
            {isDone ? `Review the ${cur.label} lesson` : `Done: take the ${cur.label} quiz`}
            <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-1" />
          </Link>
          {cur.lab?.needs && !isDone && (
            <Link href={quizHref} className="inline-flex min-h-11 items-center font-bold text-brand-ink underline underline-offset-4 hover:no-underline">
              No account? Skip to the quiz
            </Link>
          )}
        </div>
      )}
    </>
  );
}

function LabBody({ lab }: { lab: LabSteps }) {
  return (
    <>
      {lab.needs && (
        <p className="mt-3 text-muted-foreground">
          <Html html={lab.needs} />
        </p>
      )}
      <ol className="mt-4 grid gap-4">
        {lab.steps.map((s, i) => (
          <li key={i} className="flex gap-3">
            <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-pill border-2 border-line-strong font-extrabold">
              {i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-bold">
                <span className="sr-only">Step {i + 1}: </span>
                <Html html={s.title} />
              </p>
              <p className="text-muted-foreground">
                <Html html={s.text} />
              </p>
              {s.prompt && (
                <div className="mt-3 flex flex-col gap-3">
                  <figure className="rounded-md border-[1.5px] border-line-strong bg-surface-sunken p-3">
                    <figcaption className="text-[13px] font-bold text-muted-foreground">Your prompt</figcaption>
                    <p className="mt-1 whitespace-pre-wrap break-words">{s.prompt}</p>
                  </figure>
                  <div className="grid gap-2 sm:flex sm:flex-wrap [&>*]:justify-center">
                    <CopyButton label="Copy prompt" text={() => s.prompt} variant="outline" />
                    <a
                      href="https://chatgpt.com/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center gap-2 rounded-md border-[1.5px] border-line-strong bg-surface-raised px-4 font-bold hover:bg-muted"
                    >
                      Open ChatGPT in a new tab <ExternalLink aria-hidden="true" className="size-4" />
                      <span className="sr-only">(opens a new tab)</span>
                    </a>
                  </div>
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}
