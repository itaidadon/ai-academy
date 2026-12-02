"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, Play } from "lucide-react";
import { useDoneLessons } from "@/lib/progress-client";
import { nextUp, type CourseLesson } from "@/lib/progress";

export type { CourseLesson };

/** Top of the home page: "Start: 1.1 …", "Continue: 3.4 …", or, when everything is done, the Word vault. */
export function ContinueButton({ course }: { course: CourseLesson[] }) {
  const done = useDoneLessons();
  if (!done) return <div className="mt-6 min-h-11" aria-hidden="true" />; // keeps the space while loading
  const started = course.some((l) => done.includes(l.n));
  const next = nextUp(course, done);
  if (!next) {
    if (!course.every((l) => done.includes(l.n))) return null;
    return (
      <p className="mt-6">
        <Link href="/vault" className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-md bg-primary px-5 py-2.5 font-bold text-primary-foreground shadow-glow-brand hover:bg-primary/90">
          <BookOpen aria-hidden="true" className="size-4 shrink-0" />
          <span>You finished every lesson! Visit your Word vault</span>
          <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
        </Link>
      </p>
    );
  }
  return (
    <p className="mt-6">
      <Link
        href={`/lessons/${next.slug}`}
        className="group inline-flex min-h-11 max-w-full items-center gap-2 rounded-md bg-primary px-5 py-2.5 font-bold text-primary-foreground shadow-glow-brand hover:bg-primary/90"
      >
        <Play aria-hidden="true" className="size-4 shrink-0" />
        <span>
          {started ? "Continue" : "Start"}: {next.label} {next.title}
        </span>
        <ArrowRight aria-hidden="true" className="size-4 shrink-0 transition-transform group-hover:translate-x-1" />
      </Link>
    </p>
  );
}
