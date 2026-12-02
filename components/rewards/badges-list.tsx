"use client";

import { Award, Lock } from "lucide-react";
import { useNow, useRewards } from "@/lib/rewards-client";
import { localIsoDate, showDate, totalPoints, type Badge } from "@/lib/rewards";
import { EMPTY_STREAK, viewStreak } from "@/lib/streak";
import { cn } from "@/lib/utils";

/** Badges page: earned ones in colour, the rest gray with how to earn them. */
export function BadgesList({ badges }: { badges: Badge[] }) {
  const r = useRewards();
  const has = (id: string) => !!r && `badge:${id}` in r.earned;
  const got = badges.filter((b) => has(b.id)).length;
  return (
    <div className="grid gap-6">
      <div className="max-w-[calc(var(--measure)+3rem)] rounded-lg border bg-card p-4 shadow-card sm:p-5">
        <p className="font-display text-2xl font-bold tabular-nums">{r ? `${totalPoints(r)} XP` : "XP"}</p>
        <p className="mt-1 text-muted-foreground">{r ? `${got} of ${badges.length} badges` : `${badges.length} badges`}</p>
        <p className="mt-3 text-sm text-muted-foreground">
          You earn XP by finishing lessons and units, trying the tester, and opening Go deeper. Redoing a lesson is welcome, but it doesn&apos;t earn
          XP again.
        </p>
        <StreakNote />
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {badges.map((b) => {
          const on = has(b.id);
          return (
            <li key={b.id} className={cn("flex items-start gap-3 rounded-lg border p-4", on ? "border-progress bg-progress-soft" : "bg-muted/40 text-muted-foreground")}>
              <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-pill", on ? "bg-progress text-progress-foreground" : "bg-muted")}>
                {on ? <Award aria-hidden="true" className="size-6" /> : <Lock aria-hidden="true" className="size-5" />}
              </span>
              <span>
                <span className={cn("block font-bold", on && "text-foreground")}>
                  {b.name}
                  <span className="sr-only">{on ? " (earned)" : " (not earned yet)"}</span>
                </span>
                <span className="block text-sm">{on ? `Earned ${showDate(r!.earned[`badge:${b.id}`])}` : b.how}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Day streak: how it grows, today's count and the best so far. */
function StreakNote() {
  const r = useRewards();
  const now = useNow();
  const s = r?.streak ?? EMPTY_STREAK;
  const v = viewStreak(s, localIsoDate(new Date(now ?? 0)), now ?? 0);
  return (
    <div className="mt-3 border-t pt-3 text-sm">
      <p className="font-semibold">{r && now !== null ? `Day streak: ${v.alive ? v.count : 0} ${v.alive && v.count === 1 ? "day" : "days"} · best ${v.best} ${v.best === 1 ? "day" : "days"}` : "Day streak"}</p>
      <p className="mt-1 text-muted-foreground">
        A day counts when you finish a lesson, redo a whole quiz, or run the tester after changing a rule. You get 1 skip each week (Monday to
        Sunday), used on its own if you miss a day, and a skipped day still counts.
      </p>
    </div>
  );
}
