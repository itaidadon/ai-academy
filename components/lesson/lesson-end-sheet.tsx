"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, X, Telescope } from "lucide-react";
import { Flame2 } from "@/components/rewards/flame";
import { Medallion } from "@/components/rewards/medallion";
import { ProgressRing } from "@/components/rewards/progress-ring";
import { Confetti } from "@/components/lesson/confetti";
import { GO_DEEPER_OPEN } from "@/components/rewards/go-deeper";
import { EARNED_EVENT, LESSON_END_EVENT, LESSON_END_SHOWN, LESSON_END_START, useNow, useRewards } from "@/lib/rewards-client";
import { useDoneLessons } from "@/lib/progress-client";
import { localIsoDate, pointsFor, totalPoints, type Badge } from "@/lib/rewards";
import { EMPTY_STREAK, STEADY_WEEK, viewStreak } from "@/lib/streak";
import { unlockSheetLine, unlocksIn } from "@/lib/milestones";
import { AvatarWithExtras, oneExtra } from "@/components/me/avatar-extras";
import { currentAccess, showUpNext } from "@/lib/day2";
import { useProfile } from "@/components/me/profile-client";

type Word = { term: string; short: string };
export type LessonEndProps = {
  lesson: { n: number; label: string; summary: string };
  words: Word[];
  wordLessons: number[];
  unit: { unit: number; title: string; lessons: number[]; badge: Badge | null } | null;
  badges: Badge[];
  next: { href: string; label: string } | null;
  maxXp: number;
  /** The lesson has a Go deeper: offer "Go deeper first" (Itai, Dec 3). */
  deeper?: boolean;
  /** Brief #35: one line about the next lesson in course order, and whether that lesson is premium. */
  upNext?: { text: string; targetPremium: boolean } | null;
};

/**
 * Lesson end: a bottom sheet with what this lesson earned (+XP, the streak, new vault words, badge
 * progress) and the next step. Opens when the lesson's quiz is all right; a native <dialog>, so focus
 * stays inside, Escape closes it, and the page behind can't be used until it's closed.
 */
export function LessonEndSheet({ lesson, words, wordLessons, unit, badges, next, maxXp, deeper = false, upNext = null }: LessonEndProps) {
  const ref = React.useRef<HTMLDialogElement>(null);
  // What this lesson end earned: only events between the quiz's "start" and "end" signals count.
  const collecting = React.useRef<string[] | null>(null);
  const [newly, setNewly] = React.useState<string[] | null>(null);
  const [burst, setBurst] = React.useState(0);
  const r = useRewards();
  const done = useDoneLessons();
  const now = useNow();
  const avatar = useProfile()?.avatar;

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
      setBurst((b) => b + 1);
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
  const unlocks = unlocksIn(got);
  const newBadges = got.filter((id) => id.startsWith("badge:")).map((id) => badges.find((b) => b.id === id.slice(6))).filter((b): b is Badge => !!b);
  const v = r && now !== null ? viewStreak(r.streak ?? EMPTY_STREAK, localIsoDate(new Date(now)), now) : null;
  const days = v?.alive ? v.count : 0;
  const unitDone = unit && done ? unit.lessons.filter((n) => done.includes(n)).length : 0;
  const unitBadgeEarned = !!(unit?.badge && r && `badge:${unit.badge.id}` in r.earned);
  const wordsKnown = done ? wordLessons.filter((n) => done.includes(n)).length : 0;
  const total = r ? totalPoints(r) : 0;
  const close = () => ref.current?.close();
  const deeperOpened = !!(r && `deeper:${lesson.n}` in r.earned);
  // Close the sheet, then open the lesson's Go deeper and go there. The box's own open event gives the XP.
  const goDeeper = () => {
    close();
    window.setTimeout(() => window.dispatchEvent(new CustomEvent(GO_DEEPER_OPEN, { detail: { lesson: lesson.n } })), 0);
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby="lesson-end-title"
      onClick={(e) => {
        if (e.target === ref.current) close(); // a tap outside the sheet closes it
      }}
      // The dialog fills the screen (transparent); the sheet is centered in it, with the confetti behind it.
      className="lesson-end-sheet fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none items-center justify-center bg-transparent p-3 text-foreground backdrop:bg-black/60 open:flex"
    >
      <Confetti run={burst} big={newBadges.length > 0} />
      <div className="lesson-end-panel relative z-10 flex max-h-[calc(100dvh-24px)] w-full max-w-lg flex-col overflow-hidden rounded-lg border bg-surface-raised shadow-raised">
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="lesson-end-title" className="font-sans text-[13px] font-bold uppercase tracking-[0.08em] text-brand-ink">
            Lesson {lesson.label} done{firstTime ? "" : " again"}
          </h2>
          <button type="button" onClick={close} aria-label="Close" className="flex size-11 items-center justify-center rounded-pill hover:bg-muted">
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>

        <div className="flex flex-col items-center text-center">
          <ProgressRing value={Math.min(days, STEADY_WEEK)} max={STEADY_WEEK} tone="streak" size={112}>
            <Flame2 size={44} />
          </ProgressRing>
          <p className="mt-3 rounded-pill border border-streak bg-streak-soft px-3 py-1 text-sm font-bold text-streak">
            {days === 0
              ? "Day streak: start one today"
              : `Streak: ${days} ${days === 1 ? "day" : "days"}`}
          </p>
          <p className="mt-3 font-display text-[34px] font-extrabold leading-none">
            <span className="text-gold">{xp > 0 ? `+${xp} XP` : "+0 XP"}</span> earned
          </p>
          <p className="mt-2 text-muted-foreground">
            {xp > 0 ? lesson.summary : "A redo earns nothing new, and nothing is ever taken away. Nice practice."}
          </p>
        </div>

        <ul className="grid grid-cols-3 gap-2 text-center">
          <li className="flex flex-col items-center gap-1">
            <ProgressRing value={total} max={maxXp} tone="xp" size={60}>{total}</ProgressRing>
            <span className="text-[13px] font-bold">XP total</span>
          </li>
          {unit?.badge && (
            <li className="flex flex-col items-center gap-1">
              <ProgressRing value={unitDone} max={unit.lessons.length} tone="gold" size={60}>
                {unitDone}/{unit.lessons.length}
              </ProgressRing>
              <span className="text-[13px] font-bold">
                Badge progress
                <span className="sr-only">: {unit.badge.name}, {unitDone} of {unit.lessons.length} lessons</span>
              </span>
            </li>
          )}
          <li className="flex flex-col items-center gap-1">
            <ProgressRing value={wordsKnown} max={wordLessons.length} tone="brand" size={60}>
              <span className="text-[13px]">{wordsKnown}/{wordLessons.length}</span>
            </ProgressRing>
            <span className="text-[13px] font-bold">Word vault</span>
          </li>
        </ul>

        {unit?.badge && !unitBadgeEarned && (
          <p className="-mt-1 text-center text-sm text-muted-foreground">
            <strong className="text-foreground">{unit.badge.name}</strong> badge: {unitDone} of {unit.lessons.length} lessons
          </p>
        )}

        {newBadges.map((b) => (
          <p key={b.id} className="flex items-center gap-3 rounded-md bg-progress-soft p-3">
            <Medallion earned size={48} />
            <strong>Badge earned: {b.name}</strong>
          </p>
        ))}

        {/* XP milestones (Brief #28): what this lesson end unlocked, right under the badge rows. */}
        {unlocks.map((u) => (
          <div key={u.m.key} data-unlock={u.m.key} className="flex items-center gap-3 rounded-md bg-xp-soft p-3">
            <AvatarWithExtras avatar={avatar} worn={u.extra ? oneExtra(u.m.key) : {}} size={48} />
            <p className="text-sm">
              <strong className="block">{unlockSheetLine(u)}</strong>
              <Link href="/me" className="inline-flex min-h-11 items-center font-bold text-brand-ink underline underline-offset-4 hover:no-underline">
                Wear it on Me
              </Link>
            </p>
          </div>
        ))}

        {firstTime && words.length > 0 && (
          <section aria-labelledby="lesson-end-words" className="text-center">
            <h3 id="lesson-end-words" className="font-sans text-[13px] font-bold text-muted-foreground">
              Newly unlocked in your word vault · {wordsKnown} of {wordLessons.length}
            </h3>
            <dl className="mt-2 grid gap-3">
              {words.map((w) => (
                <div key={w.term} className="flex flex-col items-center gap-1">
                  <dt className="inline-flex items-center gap-1.5 rounded-pill border-[1.5px] border-line-strong px-3 py-1 font-bold">
                    <BookOpen aria-hidden="true" className="size-4" /> {w.term}
                  </dt>
                  <dd className="text-sm">{w.short}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

      </div>
        {/* The next step stays in view; the content above scrolls if the screen is short. */}
        <div className="grid gap-2 border-t border-border p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          {/* Brief #35: what's next, as a question (no pressure). Hidden after the beta if it points into a
              premium unit the learner can't open (lib/day2.ts). */}
          {upNext && showUpNext(upNext.targetPremium, currentAccess()) && (
            <div data-up-next className="mb-1 rounded-md bg-brand-soft px-4 py-2.5">
              <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-brand-ink">Up next</p>
              <p className="mt-0.5">{upNext.text}</p>
            </div>
          )}
          {deeper && (
            // Placeholder wording (the Writer may adjust).
            <button
              type="button"
              onClick={goDeeper}
              className="flex min-h-12 items-center justify-center gap-2 rounded-md border-[1.5px] border-primary px-5 font-bold text-brand-ink hover:bg-brand-soft"
            >
              <Telescope aria-hidden="true" className="size-4 shrink-0" />
              {deeperOpened ? "Read Go deeper again" : "Go deeper first (+2 XP)"}
            </button>
          )}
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
