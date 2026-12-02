import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getUnits } from "@/lib/units";
import { allBadges } from "@/lib/rewards";
import { BadgesList } from "@/components/rewards/badges-list";

export const metadata: Metadata = { title: "Points and badges", description: "Your points and badges. Saved in this browser only.", robots: { index: false, follow: false } };

export default function BadgesPage() {
  const badges = allBadges(getUnits().map((u) => ({ unit: u.unit, lessons: u.lessons })));
  return (
    <article className="flex flex-col gap-6">
      <header>
        <Link href="/" className="inline-flex items-center gap-1 rounded-sm text-sm font-semibold text-primary hover:underline">
          <ArrowLeft aria-hidden="true" className="size-4" /> All lessons
        </Link>
        <h1 className="mt-3 text-2xl font-extrabold sm:text-3xl">Points and badges</h1>
        <p className="mt-2 max-w-[var(--measure)] text-muted-foreground">
          Rewards live in this browser only. Another browser starts at zero; &ldquo;Clear my progress&rdquo; removes them.
        </p>
      </header>
      <BadgesList badges={badges} />
    </article>
  );
}
