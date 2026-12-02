"use client";

import Link from "next/link";
import { Award } from "lucide-react";
import { useRewards } from "@/lib/rewards-client";
import { earnedBadges, totalPoints, type Badge } from "@/lib/rewards";

/** Home page: one quiet line with points and badges, linking to the badges page. */
export function RewardsLine({ badges }: { badges: Badge[] }) {
  const r = useRewards();
  const pts = r ? totalPoints(r) : 0;
  const got = r ? earnedBadges(r).filter((id) => badges.some((b) => b.id === id)).length : 0;
  return (
    <p className="mt-3">
      <Link href="/badges" className="inline-flex min-h-11 items-center gap-2 rounded-sm font-semibold text-primary underline underline-offset-4 hover:no-underline">
        <Award aria-hidden="true" className="size-4" />
        {r ? `${pts} points · ${got} of ${badges.length} badges` : "Points and badges"}
      </Link>
    </p>
  );
}
