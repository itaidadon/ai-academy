import type { Metadata } from "next";
import { MePage } from "@/components/me/me-page";
import { getUnits } from "@/lib/units";
import { allBadges, maxPoints } from "@/lib/rewards";
import { getAllLessons } from "@/lib/lessons";
import { getVaultWords } from "@/lib/glossary";

export const metadata: Metadata = {
  title: "Me",
  description: "Your nickname, avatar, theme and motion settings, and what's saved on this device.",
  robots: { index: false, follow: false },
};

export default function Me() {
  const units = getUnits().map((u) => ({ unit: u.unit, lessons: u.lessons }));
  const shown = new Set(units.flatMap((u) => u.lessons));
  const maxXp = maxPoints(units, { tester: getUnits().some((u) => u.tester), deeperLessons: getAllLessons().filter((l) => shown.has(l.order) && l.goDeeper).length });
  // The vault count matches the Word vault page: words from the units on the site.
  const onSite = new Set(getUnits().map((u) => u.unit));
  const vaultLessons = getVaultWords()
    .filter((w) => onSite.has(w.unit))
    .map((w) => w.lesson);
  return <MePage badgeIds={allBadges(units).map((b) => b.id)} maxXp={maxXp} vaultLessons={vaultLessons} />;
}
