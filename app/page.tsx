import Link from "next/link";
import { ArrowRight, Crown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { CourseLesson } from "@/lib/progress";
import { UpNext, type UpNextLesson } from "@/components/home/up-next";
import { StreakCard } from "@/components/home/streak-card";
import { HomeTiles } from "@/components/home/home-tiles";
import { NewThisWeekBanner } from "@/components/progress/new-this-week";
import { allBadges } from "@/lib/rewards";
import { getVaultWords } from "@/lib/glossary";
import { getUnits } from "@/lib/units";
import { neededFor } from "@/lib/locks";
import { getAllLessons } from "@/lib/lessons";
import { labUnits } from "@/lib/lab";

export default function HomePage() {
  const lessons = getAllLessons();
  const units = getUnits();
  // Course order: visible units in order, each unit's lessons in order.
  const course: CourseLesson[] = units.flatMap((u) =>
    lessons.filter((l) => l.unit === u.unit).map((l) => ({ n: l.order, label: l.label, title: l.title, slug: l.slug, chain: neededFor(l.requires).map((c) => c.n) }))
  );
  const vaultLessons = getVaultWords().map((w) => w.lesson);
  const badges = allBadges(units.map((u) => ({ unit: u.unit, lessons: u.lessons })));
  const upNext: UpNextLesson[] = course.map((c) => {
    const l = lessons.find((x) => x.order === c.n)!;
    return { ...c, unit: l.unit ?? 0, minutes: l.minutes, summary: l.summary ?? "" };
  });
  const minutes = lessons.map((l) => l.minutes);
  const [minMinutes, maxMinutes] = [Math.min(...minutes), Math.max(...minutes)];
  // Weekly Project Lab: the newest premium unit on the site (its lessons are the week's build).
  const lab = [...units].reverse().find((u) => u.premium);
  const labLessons = lab ? lessons.filter((l) => l.unit === lab.unit) : [];
  const labFirst = labLessons[0];
  const labMin = Math.min(...labLessons.map((l) => l.minutes));
  const labMax = Math.max(...labLessons.map((l) => l.minutes));

  return (
    <>
      <div className="mx-auto flex max-w-2xl flex-col gap-5">
        <section aria-labelledby="home-title">
          <h1 id="home-title" className="text-[32px] font-extrabold leading-[1.1] sm:text-[40px]">
            Understand AI by <span className="text-primary">trying it.</span>
          </h1>
          <p className="mt-3 text-lg text-muted-foreground">
            Short lessons that start with something to do, not a wall of text. {minMinutes} to {maxMinutes} minutes each.
          </p>
        </section>
        <UpNext course={upNext} mapHref="/course" />
        <StreakCard />
        <NewThisWeekBanner units={units.map((u) => ({ unit: u.unit, title: u.title, releaseOn: u.releaseOn, href: `/course#unit-${u.unit}-title` }))} />
        {lab && labFirst && (
          <section aria-labelledby="lab-title" className="rounded-lg border-2 border-gold bg-card p-4 shadow-card sm:p-6">
            <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-muted-foreground">Weekly Project Lab</p>
            <Badge variant="premium" className="mt-2">
              <Crown aria-hidden="true" className="size-3.5" /> Premium · free in beta
            </Badge>
            <h2 id="lab-title" className="mt-2 text-[21px] font-bold leading-7">
              Unit {lab.unit}: {lab.title}
            </h2>
            {lab.blurb && <p className="mt-2 text-muted-foreground">{lab.blurb}</p>}
            <p className="mt-2 text-sm text-muted-foreground">
              {lab.lessons.length} lessons · {labMin === labMax ? labMin : `${labMin} to ${labMax}`} min each
            </p>
            <p className="mt-4">
              <Link
                href={labUnits().includes(lab.unit) ? `/lab/${lab.unit}` : `/lessons/${labFirst.slug}`}
                className="group inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-md border-[1.5px] border-line-strong bg-surface-raised px-5 font-bold hover:bg-muted"
              >
                Open the lab <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </p>
          </section>
        )}
        <HomeTiles wordLessons={vaultLessons} badgeIds={badges.map((b) => b.id)} />
      </div>

    </>
  );
}
