"use client";

import Link from "next/link";
import { Award } from "lucide-react";
import { useNow, useRewards } from "@/lib/rewards-client";
import { earnedBadges, localIsoDate, totalPoints, type Badge } from "@/lib/rewards";
import { EMPTY_STREAK, viewStreak } from "@/lib/streak";

/** Home page: one quiet line, "120 XP · 4 badges · 3-day streak", linking to the badges page. */
export function RewardsLine({ badges }: { badges: Badge[] }) {
  const r = useRewards();
  const now = useNow();
  if (!r || now === null) {
    return (
      <p className="mt-3">
        <Link href="/badges" className="inline-flex min-h-11 items-center gap-2 rounded-sm font-semibold text-primary underline underline-offset-4 hover:no-underline">
          <Award aria-hidden="true" className="size-4" /> XP and badges
        </Link>
      </p>
    );
  }
  const xp = totalPoints(r);
  const got = earnedBadges(r).filter((id) => badges.some((b) => b.id === id)).length;
  const s = r.streak ?? EMPTY_STREAK;
  const today = localIsoDate(new Date(now));
  const v = viewStreak(s, today, now);
  const parts = [`${xp} XP`, `${got} ${got === 1 ? "badge" : "badges"}`];
  if (v.alive && v.count > 0) parts.push(`${v.count}-day streak`);
  // The gentle reset message, on the day a new streak starts after a longer one.
  const fresh = s.count === 1 && s.best > 1 && s.lastDay === today;
  return (
    <div className="mt-3">
      <Link href="/badges" className="inline-flex min-h-11 items-center gap-2 rounded-sm font-semibold text-primary underline underline-offset-4 hover:no-underline">
        <Award aria-hidden="true" className="size-4" /> {parts.join(" · ")}
      </Link>
      {fresh ? (
        <p className="text-sm text-muted-foreground">New streak, day 1. Your best: {s.best} days.</p>
      ) : v.alive && v.count > 0 && v.skips > 0 ? (
        <p className="text-sm text-muted-foreground">1 skip ready this week: a missed day won&apos;t break your streak.</p>
      ) : null}
    </div>
  );
}
