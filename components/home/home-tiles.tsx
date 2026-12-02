"use client";

import Link from "next/link";
import { BookOpen, Trophy } from "lucide-react";
import { useDoneLessons } from "@/lib/progress-client";
import { useRewards } from "@/lib/rewards-client";
import { earnedBadges } from "@/lib/rewards";

const tile = "flex min-h-24 flex-col gap-1 rounded-lg border bg-card p-4 shadow-card hover:border-primary";

/** Home: two small tiles, Word vault and Badges, with this device's counts. */
export function HomeTiles({ wordLessons, badgeIds }: { wordLessons: number[]; badgeIds: string[] }) {
  const done = useDoneLessons();
  const r = useRewards();
  const words = done ? wordLessons.filter((n) => done.includes(n)).length : null;
  const got = r ? earnedBadges(r).filter((id) => badgeIds.includes(id)).length : null;
  return (
    <div className="grid grid-cols-2 gap-3">
      <Link href="/vault" className={tile}>
        <BookOpen aria-hidden="true" className="size-5 text-primary" />
        <span className="font-bold">Word vault</span>
        <span className="text-sm text-muted-foreground">{words === null ? `${wordLessons.length} words` : `${words} of ${wordLessons.length} words`}</span>
      </Link>
      <Link href="/badges" className={tile}>
        <Trophy aria-hidden="true" className="size-5 text-gold" />
        <span className="font-bold">Badges</span>
        <span className="text-sm text-muted-foreground">{got === null ? `${badgeIds.length} badges` : `${got} of ${badgeIds.length} earned`}</span>
      </Link>
    </div>
  );
}
