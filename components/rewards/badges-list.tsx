"use client";

import { Diamond, Snowflake } from "lucide-react";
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
      <TrophyShelf badges={badges} />

      <section aria-labelledby="xp-title" className="rounded-lg border bg-card p-4 shadow-card sm:p-6">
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
      </section>

      <StreakNote />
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
        <span className="text-sm font-bold">XP</span>
      </li>
      <li className="flex flex-col items-center gap-1.5">
        <ProgressRing value={got} max={total} tone="gold">{ready ? `${got}/${total}` : "…"}</ProgressRing>
        <span className="text-sm font-bold">Badge progress</span>
      </li>
      <li className="flex flex-col items-center gap-1.5">
        <ProgressRing value={toward} max={STEADY_WEEK} tone="streak"><Flame2 size={22} /></ProgressRing>
        <span className="text-sm font-bold">
          Streak glow · {toward}/{STEADY_WEEK}
          <span className="sr-only"> days toward Steady week</span>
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
