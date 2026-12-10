import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getUnits, rewardUnits } from "@/lib/units";
import { allBadges, maxPoints } from "@/lib/rewards";
import { getAllLessons } from "@/lib/lessons";
import { BadgesList } from "@/components/rewards/badges-list";
import { appText } from "@/components/native/app-text";
import { APP_PAGE_TEXT as T } from "@/lib/app-strings";
import { APP_BUILD } from "@/lib/app-build";

export const metadata: Metadata = { title: "XP and badges", description: APP_BUILD ? T.badgesMeta.app : "Your XP, badges and day streak. Saved in this browser only.", robots: { index: false, follow: false } };

export default function BadgesPage() {
  const units = rewardUnits();
  const badges = allBadges(units);
  const shown = new Set(units.flatMap((u) => u.lessons));
  const maxXp = maxPoints(units, { tester: getUnits().some((u) => u.tester), deeperLessons: getAllLessons().filter((l) => shown.has(l.order) && l.goDeeper).length });
  return (
    <article className="flex flex-col gap-6">
      <header>
        <Link href="/course" className="inline-flex min-h-11 items-center gap-1 rounded-sm text-sm font-bold text-brand-ink underline underline-offset-4 hover:no-underline">
          <ArrowLeft aria-hidden="true" className="size-4" /> Course map
        </Link>
        <h1 className="mt-1 text-[28px] font-extrabold leading-9 sm:text-3xl">Badges</h1>
        <p className="mt-2 max-w-[var(--measure)] text-muted-foreground">
          {appText("Rewards live in this browser only. Another browser starts at zero; “Clear my progress” removes them.", T.badgesWhere.app)}
        </p>
      </header>
      <BadgesList badges={badges} maxXp={maxXp} />
    </article>
  );
}
