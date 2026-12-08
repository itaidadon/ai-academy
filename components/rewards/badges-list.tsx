"use client";

import Link from "next/link";
import { Check, Diamond, Snowflake } from "lucide-react";
import { AvatarWithExtras, oneExtra } from "@/components/me/avatar-extras";
import { useProfile } from "@/components/me/profile-client";
import { useDoneLessons } from "@/lib/progress-client";
import { MILESTONES, PATH_END, extraUnlocked, nextLine, nextMilestone, titleState } from "@/lib/milestones";
import { Medallion } from "@/components/rewards/medallion";
import { Flame2 } from "@/components/rewards/flame";
import { ProgressRing } from "@/components/rewards/progress-ring";
import { useNow, useRewards } from "@/lib/rewards-client";
import { localIsoDate, showDate, totalPoints, type Badge } from "@/lib/rewards";
import { EMPTY_STREAK, STEADY_WEEK, viewStreak } from "@/lib/streak";
import { cn } from "@/lib/utils";

/** Badges page: the trophy shelf (earned in gold, the rest gray with how to earn them), XP, and the day streak. */
export function BadgesList({ badges, maxXp }: { badges: Badge[]; maxXp: number }) {
  const r = useRewards();
  const has = (id: string) => !!r && `badge:${id}` in r.earned;
  const got = badges.filter((b) => has(b.id)).length;
  return (
    <div className="grid gap-6">
      <p className="-mt-2 text-sm font-semibold text-muted-foreground">{r ? `${got} of ${badges.length} earned` : `${badges.length} badges`}</p>
      <RingsRow got={got} total={badges.length} maxXp={maxXp} />
      {/* Phones: shelf, XP card, streak. Desktop (Brief #28 mockup 4a): shelf and streak on the left, the XP card on the right. */}
      <div className="grid gap-6 lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:items-start">
      <div className="lg:col-start-1 lg:row-start-1">
        <TrophyShelf badges={badges} />
      </div>

      <section aria-labelledby="xp-title" className="rounded-lg border bg-card p-4 shadow-card sm:p-6 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <h2 id="xp-title" className="flex items-center gap-2 text-[21px] font-bold leading-7">
          <Diamond aria-hidden="true" className="size-5 text-xp" /> How you earn XP
        </h2>
        <p className="mt-1 font-display text-2xl font-bold tabular-nums text-xp">{r ? `${totalPoints(r)} XP` : "XP"}</p>
        <dl className="mt-3 divide-y divide-border">
          {[
            ["Finish a lesson quiz", "+10"],
            ["Finish a unit", "+25"],
            ["First tester run, final test, learn from examples", "+5 each"],
            ["Open a Go deeper", "+2"],
          ].map(([what, xp]) => (
            <div key={what} className="flex items-start justify-between gap-4 py-2.5">
              <dt>{what}</dt>
              <dd className="shrink-0 font-bold text-xp">{xp}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-sm text-muted-foreground">Redoing a lesson is welcome, but it earns nothing new. Nothing is ever taken away.</p>
        <Milestones />
      </section>

      <div className="lg:col-start-1 lg:row-start-2">
        <StreakNote />
      </div>
      </div>
    </div>
  );
}

/**
 * XP milestones (Brief #28) inside "How you earn XP": the whole path 0 to 500 (not a countdown), the
 * "Next" line, the five rows, the no-loss rule and a link to Me. Rows read the stored unlocks; only
 * the bar and the "Next" line use XP.
 */
function Milestones() {
  const r = useRewards();
  const done = useDoneLessons();
  const avatar = useProfile()?.avatar;
  const ready = r !== null && done !== null;
  const xp = r ? totalPoints(r) : 0;
  const reached = MILESTONES.filter((m) => extraUnlocked(r, m.key)).length;
  const next = ready ? nextMilestone(r) : null;
  const pct = (x: number) => Math.min(100, (x / PATH_END) * 100);
  return (
    <div className="mt-4 flex flex-col gap-2.5 border-t border-border pt-3">
      <h3 className="font-display text-lg font-bold">Milestones</h3>
      <p className="text-[15px] text-muted-foreground">Five milestones, from 0 to 500 XP. New lessons will add more ways to earn XP.</p>
      <div
        role="img"
        aria-label={`${xp} XP. Milestones from 0 to 500 XP: ${reached} of 5 reached.`}
        className="relative mx-2.5 mb-7 mt-3.5 h-3 rounded-pill bg-surface-sunken shadow-[inset_0_0_0_1px_var(--line-strong)]"
      >
        <span className="absolute inset-y-0 left-0 rounded-pill bg-xp" style={{ width: `${pct(xp)}%` }} />
        {MILESTONES.map((m) => {
          const got = extraUnlocked(r, m.key);
          return (
            <span key={m.key}>
              <span
                className={cn(
                  "absolute top-1/2 -ml-2.5 -mt-2.5 flex size-5 items-center justify-center rounded-full border-2",
                  got ? "border-xp bg-xp text-card" : "border-line-strong bg-card"
                )}
                style={{ left: `${pct(m.xp)}%` }}
              >
                {got && <Check aria-hidden="true" className="size-3" strokeWidth={3.5} />}
              </span>
              {/* 150 is right-aligned to its tick and 200 left-aligned, so the two labels move apart on phones. */}
              <span
                aria-hidden="true"
                className={cn(
                  "absolute top-[22px] whitespace-nowrap text-[13px] leading-none tabular-nums text-muted-foreground",
                  m.xp === 150 ? "-translate-x-[calc(100%-4px)]" : m.xp === 200 ? "-translate-x-1" : "-translate-x-1/2"
                )}
                style={{ left: `${pct(m.xp)}%` }}
              >
                {m.xp}
              </span>
            </span>
          );
        })}
      </div>
      <p data-next-line>{ready ? nextLine(r, done ?? []) : "\u00a0"}</p>
      <ul aria-label="Milestones" className="flex flex-col">
        {MILESTONES.map((m) => {
          const got = extraUnlocked(r, m.key);
          const isNext = !got && next?.key === m.key;
          const waits = got && ready && titleState(m, r, done ?? []) === "needs-lesson";
          return (
            <li key={m.key} data-milestone={m.key} className="flex items-center gap-3 border-t border-border py-2.5 first:border-t-0">
              <AvatarWithExtras avatar={avatar} worn={oneExtra(m.key)} size={40} locked={ready && !got} />
              <span className="min-w-0 flex-1 leading-snug">
                <b className="block text-base">
                  {m.extra} · {m.title}
                </b>
                <span className="text-[15px] text-muted-foreground">
                  {m.xp} XP{waits && m.needs ? ` · title after lesson ${m.needs.label}` : ""}
                </span>
              </span>
              {/* No state pill until the saved data is read, so nothing flashes "Reach N XP" (QA L1). */}
              {ready && <span
                className={cn(
                  "whitespace-nowrap rounded-pill px-2.5 py-0.5 text-[13px] font-bold",
                  got ? "bg-success-soft text-success" : isNext ? "bg-xp-soft text-xp" : "bg-surface-sunken text-ink-faint"
                )}
              >
                {got ? "Unlocked" : isNext ? "Next" : `Reach ${m.xp} XP`}
              </span>}
            </li>
          );
        })}
      </ul>
      <p className="text-[15px] text-muted-foreground">XP is never spent and never goes down. What you unlock stays yours.</p>
      <Link
        href="/me"
        className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md border-[1.5px] border-line-strong px-4 font-bold text-foreground no-underline hover:bg-surface-raised"
      >
        Wear your extras on Me
      </Link>
    </div>
  );
}

/** The trophy shelf: every badge, earned ones in gold with the date, the rest gray with how to earn them. */
export function TrophyShelf({ badges }: { badges: Badge[] }) {
  const r = useRewards();
  const has = (id: string) => !!r && `badge:${id}` in r.earned;
  return (
      <ul className="grid grid-cols-3 gap-x-2 gap-y-5 rounded-lg border bg-card p-4 shadow-card sm:grid-cols-4 sm:p-6">
        {badges.map((b) => {
          const on = has(b.id);
          return (
            <li key={b.id} className="flex flex-col items-center gap-2 text-center">
              <Medallion earned={on} />
              <span className={cn("block text-sm font-bold leading-tight", !on && "text-muted-foreground")}>
                {b.name}
                <span className="sr-only">{on ? " (earned)" : " (not earned yet)"}</span>
              </span>
              <span className="block text-[13px] leading-snug text-muted-foreground">{on ? `Earned ${showDate(r!.earned[`badge:${b.id}`])}` : b.how}</span>
            </li>
          );
        })}
      </ul>
  );
}

/** XP, Badge progress and Streak glow rings, each with its words and number. */
function RingsRow({ got, total, maxXp }: { got: number; total: number; maxXp: number }) {
  const r = useRewards();
  const now = useNow();
  const ready = !!r && now !== null;
  const xp = r ? totalPoints(r) : 0;
  const v = ready ? viewStreak(r.streak ?? EMPTY_STREAK, localIsoDate(new Date(now)), now) : null;
  const days = v?.alive ? v.count : 0;
  const toward = Math.min(days, STEADY_WEEK);
  return (
    <ul className="grid grid-cols-3 gap-2 rounded-lg border bg-card p-4 text-center shadow-card">
      <li className="flex flex-col items-center gap-1.5">
        <ProgressRing value={xp} max={maxXp} tone="xp">{ready ? xp : "…"}</ProgressRing>
        <span className="text-sm font-bold leading-tight">
          XP
          <span className="block text-[13px] font-normal text-muted-foreground">of {maxXp}, all lessons</span>
        </span>
      </li>
      <li className="flex flex-col items-center gap-1.5">
        <ProgressRing value={got} max={total} tone="gold">{ready ? `${got}/${total}` : "…"}</ProgressRing>
        <span className="text-sm font-bold">Badge progress</span>
      </li>
      <li className="flex flex-col items-center gap-1.5">
        <ProgressRing value={toward} max={STEADY_WEEK} tone="streak"><Flame2 size={22} /></ProgressRing>
        <span className="text-sm font-bold">
          {/* No countdown (Itai, Dec 7): the days only; the ring still shows the progress. */}
          Streak glow · {days} {days === 1 ? "day" : "days"}
        </span>
      </li>
    </ul>
  );
}

/** Day streak: how it grows, today's count, the best so far and this week's skip. */
function StreakNote() {
  const r = useRewards();
  const now = useNow();
  const s = r?.streak ?? EMPTY_STREAK;
  const v = viewStreak(s, localIsoDate(new Date(now ?? 0)), now ?? 0);
  const ready = r && now !== null;
  const days = v.alive ? v.count : 0;
  return (
    <section aria-labelledby="streak-title" className="rounded-lg bg-streak-soft p-4 sm:p-6">
      <h2 id="streak-title" className="flex items-center gap-2 text-[21px] font-bold leading-7">
        <Flame2 size={20} />
        {ready ? `Day streak: ${days} ${days === 1 ? "day" : "days"} · best ${v.best} ${v.best === 1 ? "day" : "days"}` : "Day streak"}
      </h2>
      <p className="mt-2">
        A day counts when you finish a lesson, redo a whole quiz, or run the tester after changing a rule. Missed a day? You get one free skip
        each week <Snowflake aria-hidden="true" className="inline size-4 text-xp" />, used for you. After that, a missed day starts a new
        streak at day 1. Your best is kept, and you never lose XP or badges.
      </p>
      {ready && (
        <p className="mt-2 text-sm text-muted-foreground">
          Skip this week: {!v.alive || v.count === 0 || v.skips > 0 ? "ready" : "used"}
        </p>
      )}
    </section>
  );
}
