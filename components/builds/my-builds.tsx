"use client";

import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import type { TesterConfig } from "@/lib/projects";
import type { Badge } from "@/lib/rewards";
import { earnedBadges, localIsoDate, totalPoints } from "@/lib/rewards";
import { EMPTY_STREAK, viewStreak } from "@/lib/streak";
import { useNow, useRewards } from "@/lib/rewards-client";
import { useDoneLessons } from "@/lib/progress-client";
import { builtNumbers } from "@/lib/built";
import { NOT_YET } from "@/lib/built-text";
import { useTester } from "@/components/project/scam-tester";
import { Progress } from "@/components/ui/progress";
import { TrophyShelf } from "@/components/rewards/badges-list";
import { PollPreview } from "@/components/home/poll-preview";

const card = "rounded-lg border bg-card p-4 shadow-card sm:p-6";
const eyebrow = "text-[13px] font-bold uppercase tracking-[0.08em] text-muted-foreground";
const outlineBtn =
  "group flex min-h-12 w-full items-center justify-center gap-2 rounded-md border-[1.5px] border-line-strong bg-surface-raised px-5 font-bold hover:bg-muted";
const primaryBtn =
  "group flex min-h-12 w-full items-center justify-center gap-2 rounded-md border-[1.5px] border-primary bg-primary px-5 font-bold text-primary-foreground shadow-glow-brand hover:bg-primary/90";

/** XP, day streak and words learned: three tiles at the top. */
export function BuildStats({ wordLessons }: { wordLessons: number[] }) {
  const r = useRewards();
  const now = useNow();
  const done = useDoneLessons();
  const ready = r && now !== null && done;
  const v = ready ? viewStreak(r.streak ?? EMPTY_STREAK, localIsoDate(new Date(now)), now) : null;
  const tiles = [
    { big: ready ? String(totalPoints(r)) : "…", small: "XP", cls: "bg-xp-soft text-xp" },
    { big: v ? String(v.alive ? v.count : 0) : "…", small: "day streak", cls: "bg-streak-soft text-streak" },
    { big: ready ? String(wordLessons.filter((n) => done.includes(n)).length) : "…", small: `of ${wordLessons.length} words`, cls: "bg-brand-soft text-brand-ink" },
  ];
  return (
    <ul className="grid grid-cols-3 gap-2">
      {tiles.map((t) => (
        <li key={t.small} className={`flex flex-col items-center rounded-md px-2 py-3 text-center ${t.cls}`}>
          <span className="font-display text-[22px] font-extrabold tabular-nums">{t.big}</span>
          <span className="text-[13px] font-semibold text-foreground">{t.small}</span>
        </li>
      ))}
    </ul>
  );
}

export type BuildUnit = { unit: number; position: number; title: string; lessons: { n: number; label: string; title: string; slug: string }[] };

/** Unit 3: the learner's own final-test numbers from the scam tester (same numbers as the unit summary). */
export function ScamBuild({ unit, tester, doneCount, testerHref }: { unit: BuildUnit; tester: TesterConfig; doneCount: number; testerHref: string }) {
  const done = useDoneLessons();
  const { s } = useTester(tester, doneCount);
  const nums = builtNumbers({ lessons: unit.lessons.map((l) => l.n), done, tester, state: s });
  const built = nums.rulesRight !== NOT_YET;
  return (
    <section aria-labelledby="build-3-title" className={card}>
      <div className="flex items-center justify-between gap-2">
        <p className={eyebrow}>Unit {unit.position}</p>
        {built && (
          <p className="flex items-center gap-1 text-sm font-bold text-success">
            <Check aria-hidden="true" className="size-4" /> Built
          </p>
        )}
      </div>
      <h2 id="build-3-title" className="mt-1 text-[21px] font-bold leading-7">
        {unit.title}
      </h2>
      {built ? (
        <>
          <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
            {[
              ["Right", `${nums.rulesRight} of ${nums.rulesTotal}`],
              ["Scams missed", nums.rulesMissed],
              ["False alarms", nums.rulesBlocked],
            ].map(([k, v]) => (
              <div key={k} className="flex flex-col rounded-md bg-surface-sunken px-2 py-3">
                <dt className="text-[13px] text-muted-foreground">{k}</dt>
                <dd className="whitespace-nowrap font-display text-lg font-extrabold tabular-nums sm:text-xl">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-sm text-muted-foreground">Your rules on the final test. Saved on this device.</p>
        </>
      ) : (
        <p className="mt-2 text-muted-foreground">Your detector&apos;s score shows here after you run the final test.</p>
      )}
      <p className="mt-4">
        <Link href={testerHref} className={outlineBtn}>
          Open the tester <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-1" />
        </Link>
      </p>
    </section>
  );
}

/** Unit 4: lessons done and the next one (the poll link field comes after the beta). */
export function PollBuild({ unit, labHref }: { unit: BuildUnit; labHref: string | null }) {
  const done = useDoneLessons();
  const count = done ? unit.lessons.filter((l) => done.includes(l.n)).length : 0;
  const total = unit.lessons.length;
  const next = done ? unit.lessons.find((l) => !done.includes(l.n)) : unit.lessons[0];
  return (
    <section aria-labelledby="build-4-title" className={card}>
      <div className="flex items-center justify-between gap-2">
        <p className={eyebrow}>Unit {unit.position}</p>
        <p className="text-sm font-bold text-muted-foreground">{done ? `${count} of ${total} lessons done` : `${total} lessons`}</p>
      </div>
      <h2 id="build-4-title" className="mt-1 text-[21px] font-bold leading-7">
        {unit.title}
      </h2>
      {unit.unit === 4 && <PollPreview caption="Example: what a finished poll can look like" />}
      <Progress value={total ? (count / total) * 100 : 0} label={`Unit ${unit.position} lessons done: ${count} of ${total}`} className="mt-3" />
      <p className="mt-4">
        {next ? (
          <Link href={labHref ?? `/lessons/${next.slug}`} className={primaryBtn}>
            Next: {next.label} {next.title} <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-1" />
          </Link>
        ) : (
          <span className="flex items-center gap-2 font-bold text-success">
            <Check aria-hidden="true" className="size-5" /> All {total} lessons done
          </span>
        )}
      </p>
    </section>
  );
}

/** Trophy shelf with "N of 12 earned". */
export function BuildTrophies({ badges }: { badges: Badge[] }) {
  const r = useRewards();
  const got = r ? earnedBadges(r).filter((id) => badges.some((b) => b.id === id)).length : null;
  return (
    <section aria-labelledby="trophy-title">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="trophy-title" className="text-[21px] font-bold leading-7">
          Trophy shelf
        </h2>
        <p className="text-sm font-bold text-muted-foreground">{got === null ? `${badges.length} badges` : `${got} of ${badges.length} earned`}</p>
      </div>
      <div className="mt-3">
        <TrophyShelf badges={badges} />
      </div>
      <p className="mt-3">
        <Link href="/badges" className="inline-flex min-h-11 items-center gap-1 font-bold text-brand-ink underline underline-offset-4 hover:no-underline">
          See all badges, XP and streak <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </p>
    </section>
  );
}
