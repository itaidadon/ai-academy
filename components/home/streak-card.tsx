"use client";

import { Flame, Snowflake } from "lucide-react";
import { useNow, useRewards } from "@/lib/rewards-client";
import { localIsoDate } from "@/lib/rewards";
import { EMPTY_STREAK, viewStreak } from "@/lib/streak";

const SKIP_LINE = "Missed a day? You get one free skip each week.";

/** Home: one short streak line. Read-only; the streak rules live in lib/streak.ts. */
export function StreakCard() {
  const r = useRewards();
  const now = useNow();
  if (!r || now === null) return <div aria-hidden="true" className="min-h-[88px]" />;
  const s = r.streak ?? EMPTY_STREAK;
  const today = localIsoDate(new Date(now));
  const v = viewStreak(s, today, now);
  const days = v.alive ? v.count : 0;
  const todayDone = s.lastDay === today;
  // The gentle restart message, on the day a new streak starts after a longer one.
  const fresh = s.count === 1 && s.best > 1 && todayDone;
  const skipUsed = v.alive && days > 0 && v.skips === 0;

  let lead: string;
  let rest: string;
  if (fresh) {
    lead = "New streak, day 1.";
    rest = `Your best: ${s.best} days.`;
  } else if (days === 0) {
    lead = "Start a day streak.";
    rest = `Finish a lesson today to make it 1. ${SKIP_LINE}`;
  } else if (todayDone) {
    lead = `${days} day streak.`;
    rest = `Today counts. Come back tomorrow to make it ${days + 1}. ${skipUsed ? "This week's skip is used." : SKIP_LINE}`;
  } else {
    lead = `${days} day streak.`;
    rest = `Finish a lesson today to make it ${days + 1}. ${skipUsed ? "This week's skip is used." : SKIP_LINE}`;
  }
  return (
    <section aria-label="Day streak" className="flex gap-3 rounded-lg bg-streak-soft p-4">
      {skipUsed ? (
        <Snowflake aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-xp" />
      ) : (
        <Flame aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-streak" />
      )}
      <p>
        <strong className="text-streak">{lead}</strong> {rest}
      </p>
    </section>
  );
}
