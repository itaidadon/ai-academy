"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Diamond, Flame, Trophy, X } from "lucide-react";
import { EARNED_EVENT, LESSON_END_EVENT, LESSON_END_SHOWN, LESSON_END_START, useNow, useRewards } from "@/lib/rewards-client";
import { useDoneLessons } from "@/lib/progress-client";
import { localIsoDate, pointsFor, totalPoints, type Badge } from "@/lib/rewards";
import { EMPTY_STREAK, viewStreak } from "@/lib/streak";
import { Progress } from "@/components/ui/progress";

type Word = { term: string; short: string };
export type LessonEndProps = {
  lesson: { n: number; label: string; summary: string };
  words: Word[];
  wordLessons: number[];
  unit: { unit: number; title: string; lessons: number[]; badge: Badge | null } | null;
  badges: Badge[];
  next: { href: string; label: string } | null;
};

/**
 * Lesson end: a bottom sheet with what this lesson earned (+XP, the streak, new vault words, badge
 * progress) and the next step. Opens when the lesson's quiz is all right; a native <dialog>, so focus
 * stays inside, Escape closes it, and the page behind can't be used until it's closed.
 */
export function LessonEndSheet({ lesson, words, wordLessons, unit, badges, next }: LessonEndProps) {
  const ref = React.useRef<HTMLDialogElement>(null);
  // What this lesson end earned: only events between the quiz's "start" and "end" signals count.
  const collecting = React.useRef<string[] | null>(null);
  const [newly, setNewly] = React.useState<string[] | null>(null);
  const r = useRewards();
  const done = useDoneLessons();
  const now = useNow();

  React.useEffect(() => {
    const mine = (ev: Event) => (ev as CustomEvent<{ lesson: number }>).detail.lesson === lesson.n;
    const onStart = (ev: Event) => {
      if (mine(ev)) collecting.current = [];
    };
    const onEarned = (ev: Event) => collecting.current?.push(...(ev as CustomEvent<{ newly: string[] }>).detail.newly);
    const onEnd = (ev: Event) => {
      if (!mine(ev)) return;
      setNewly(collecting.current ?? []);
      collecting.current = null;
      const d = ref.current;
      if (!d) return;
      if (!d.open) {
        try {
          d.showModal();
        } catch {
          // Older browsers without modal dialogs: show it in place instead of not at all.
          d.setAttribute("open", "");
        }
      }
      if (d.open) window.dispatchEvent(new Event(LESSON_END_SHOWN));
    };
    window.addEventListener(LESSON_END_START, onStart);
    window.addEventListener(EARNED_EVENT, onEarned);
    window.addEventListener(LESSON_END_EVENT, onEnd);
    return () => {
      window.removeEventListener(LESSON_END_START, onStart);
      window.removeEventListener(EARNED_EVENT, onEarned);
      window.removeEventListener(LESSON_END_EVENT, onEnd);
    };
  }, [lesson.n]);

  const got = newly ?? [];
  const xp = got.reduce((n, id) => n + pointsFor(id), 0);
  const firstTime = got.includes(`lesson:${lesson.n}`);
  const newBadges = got.filter((id) => id.startsWith("badge:")).map((id) => badges.find((b) => b.id === id.slice(6))).filter((b): b is Badge => !!b);
  const v = r && now !== null ? viewStreak(r.streak ?? EMPTY_STREAK, localIsoDate(new Date(now)), now) : null;
  const days = v?.alive ? v.count : 0;
  const unitDone = unit && done ? unit.lessons.filter((n) => done.includes(n)).length : 0;
  const unitBadgeEarned = !!(unit?.badge && r && `badge:${unit.badge.id}` in r.earned);
  const wordsKnown = done ? wordLessons.filter((n) => done.includes(n)).length : 0;
  const close = () => ref.current?.close();

  return (
    <dialog
      ref={ref}
      aria-labelledby="lesson-end-title"
      onClick={(e) => {
        if (e.target === ref.current) close(); // a tap on the dimmed page closes it
      }}
      className="lesson-end-sheet fixed inset-x-0 bottom-0 top-auto m-0 mx-auto max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-lg border border-b-0 bg-surface-raised p-0 text-foreground shadow-raised backdrop:bg-black/60"
    >
      <div className="flex flex-col gap-4 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between gap-2">
          <h2 id="lesson-end-title" className="font-sans text-[13px] font-bold uppercase tracking-[0.08em] text-brand-ink">
            Lesson {lesson.label} done{firstTime ? "" : " again"}
          </h2>
          <button type="button" onClick={close} aria-label="Close" className="flex size-11 items-center justify-center rounded-pill hover:bg-muted">
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>

        <div className="text-center">
          <Diamond aria-hidden="true" className="mx-auto size-9 text-xp" />
          <p className="mt-1 font-display text-[40px] font-extrabold leading-none text-xp">{xp > 0 ? `+${xp} XP` : "+0 XP"}</p>
          <p className="mt-2 text-muted-foreground">
            {xp > 0 ? lesson.summary : "A redo earns nothing new, and nothing is ever taken away. Nice practice."}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <p className="flex flex-col rounded-md bg-streak-soft p-3">
            <span className="flex items-center gap-1.5 font-display text-xl font-extrabold text-streak">
              <Flame aria-hidden="true" className="size-5" /> {days} {days === 1 ? "day" : "days"}
            </span>
            <span className="text-sm">Day streak · today counts</span>
          </p>
          <p className="flex flex-col rounded-md bg-xp-soft p-3">
            <span className="flex items-center gap-1.5 font-display text-xl font-extrabold text-xp">
              <Diamond aria-hidden="true" className="size-5" /> {r ? totalPoints(r) : 0} XP
            </span>
            <span className="text-sm">Your total</span>
          </p>
        </div>

        {firstTime && words.length > 0 && (
          <section aria-labelledby="lesson-end-words" className="rounded-md border-[1.5px] border-primary p-4">
            <h3 id="lesson-end-words" className="flex items-center gap-1.5 font-sans text-[13px] font-bold text-brand-ink">
              <BookOpen aria-hidden="true" className="size-4" /> New in your word vault · {wordsKnown} of {wordLessons.length}
            </h3>
            <dl className="mt-2 grid gap-2">
              {words.map((w) => (
                <div key={w.term}>
                  <dt className="font-display text-lg font-bold">{w.term}</dt>
                  <dd className="text-sm">{w.short}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {newBadges.map((b) => (
          <p key={b.id} className="flex items-center gap-3 rounded-md bg-progress-soft p-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-pill border-[3px] border-gold text-gold">
              <Trophy aria-hidden="true" className="size-5" />
            </span>
            <span>
              <strong>Badge earned: {b.name}</strong>
            </span>
          </p>
        ))}

        {unit?.badge && !unitBadgeEarned && (
          <div className="flex items-center gap-3">
            <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-pill border-2 border-dashed border-line-strong text-ink-faint">
              <Trophy className="size-5" />
            </span>
            <div className="flex-1">
              <p className="text-sm">
                <strong>{unit.badge.name}</strong> badge: {unitDone} of {unit.lessons.length} lessons
              </p>
              <Progress value={(unitDone / unit.lessons.length) * 100} label={`${unit.badge.name} badge: ${unitDone} of ${unit.lessons.length} lessons`} className="mt-1" />
            </div>
          </div>
        )}

        <div className="mt-2 grid gap-2">
          {next && (
            <Link
              href={next.href}
              className="group flex min-h-12 items-center justify-center gap-2 rounded-md border-[1.5px] border-primary bg-primary px-5 text-center font-bold text-primary-foreground shadow-glow-brand hover:bg-primary/90"
            >
              {next.label} <ArrowRight aria-hidden="true" className="size-4 shrink-0 transition-transform group-hover:translate-x-1" />
            </Link>
          )}
          <Link href="/course" className="flex min-h-12 items-center justify-center rounded-md border-[1.5px] border-line-strong px-5 font-bold hover:bg-muted">
            Back to the course map
          </Link>
          <p className="text-center text-[13px] text-muted-foreground">Saved on this device.</p>
        </div>
      </div>
    </dialog>
  );
}
