import type { Metadata } from "next";
import { getUnits, rewardUnits, labHref } from "@/lib/units";
import { getAllLessons } from "@/lib/lessons";
import { getVaultWords } from "@/lib/glossary";
import { allBadges } from "@/lib/rewards";
import { labUnits } from "@/lib/lab";
import { APP_BUILD } from "@/lib/app-build";
import { APP_PAGE_TEXT as T } from "@/lib/app-strings";
import { BuildStats, BuildTrophies, PollBuild, ScamBuild, type BuildUnit } from "@/components/builds/my-builds";

export const metadata: Metadata = {
  title: "My builds",
  // The iPhone app build has its own words (Brief #36); the website's stay as they are.
  description: APP_BUILD ? T.buildsMeta.app : "What you've built, your XP, streak and badges. Saved in this browser only.",
  robots: { index: false, follow: false },
};

export default function MyBuildsPage() {
  const units = getUnits();
  const lessons = getAllLessons();
  const asBuild = (n: number): BuildUnit | null => {
    const u = units.find((x) => x.unit === n);
    return u
      ? { unit: u.unit, position: u.position, title: u.title, lessons: lessons.filter((l) => l.unit === n).map((l) => ({ n: l.order, label: l.label, title: l.title, slug: l.slug })) }
      : null;
  };
  // Unit 3's scam tester: its final test lives in the lesson whose tester opens on the rules for the exam.
  const u3 = units.find((u) => u.unit === 3 && u.tester);
  const b3 = asBuild(3);
  const finalLesson = lessons.find((l) => l.unit === 3 && /final/i.test(l.slug)) ?? lessons.find((l) => l.unit === 3);
  const b4 = asBuild(4);
  const badges = allBadges(rewardUnits());

  return (
    <article className="mx-auto flex max-w-2xl flex-col gap-5">
      <h1 className="text-[28px] font-extrabold leading-9 sm:text-3xl">My builds</h1>
      <BuildStats wordLessons={getVaultWords().map((w) => w.lesson)} />
      {u3 && u3.tester && b3 && finalLesson && (
        <ScamBuild unit={b3} tester={u3.tester} doneCount={u3.done.length} testerHref={`/lessons/${finalLesson.slug}`} />
      )}
      {b4 && <PollBuild unit={b4} labHref={labUnits().includes(4) ? labHref(4) : null} />}
      <BuildTrophies badges={badges} />
    </article>
  );
}
