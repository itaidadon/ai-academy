"use client";

import Link from "next/link";
import { Diamond, Snowflake } from "lucide-react";
import { Flame2 } from "@/components/rewards/flame";
import { useNow, useRewards } from "@/lib/rewards-client";
import { localIsoDate, totalPoints } from "@/lib/rewards";
import { EMPTY_STREAK, viewStreak } from "@/lib/streak";
import { cn } from "@/lib/utils";

const chip = "inline-flex min-h-11 items-center gap-1 whitespace-nowrap rounded-pill px-3 text-sm font-bold tabular-nums no-underline";

/**
 * Header chips: day streak and XP, each 44px tall, linking to the badges page.
 * Read-only: they show what the rewards engine saved; they never change it.
 */
export function StatChips() {
  const r = useRewards();
  const now = useNow();
  // While the page loads (or with JavaScript off) keep the space, so nothing jumps.
  if (!r || now === null) return <span aria-hidden="true" className="inline-block min-h-11 w-[132px]" />;
  const xp = totalPoints(r);
  const v = viewStreak(r.streak ?? EMPTY_STREAK, localIsoDate(new Date(now)), now);
  const days = v.alive ? v.count : 0;
  // A skip covers a missed day once a week; when this week's skip is used, the chip says so.
  const skipUsed = v.alive && v.count > 0 && v.skips === 0;
  const streakLabel = `${days} day streak${skipUsed ? ", this week's skip used" : ""}. See badges and streak`;
  return (
    <span className="flex items-center gap-2">
      <Link href="/badges" aria-label={streakLabel} className={cn(chip, "bg-streak-soft text-streak shadow-glow-streak ring-1 ring-inset ring-streak/40")}>
        <Flame2 size={16} /> {days}
        {skipUsed && <Snowflake aria-hidden="true" className="size-3.5 text-xp" />}
      </Link>
      <Link href="/badges" aria-label={`${xp} XP. See badges and XP`} className={cn(chip, "bg-xp-soft text-xp shadow-glow-xp ring-1 ring-inset ring-xp/40")}>
        <Diamond aria-hidden="true" className="size-4" /> {xp} XP
      </Link>
    </span>
  );
}
