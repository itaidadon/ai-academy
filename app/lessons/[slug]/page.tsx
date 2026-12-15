import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type * as React from "react";
import { ArrowLeft, Clock, Compass, Crown, Footprints, TriangleAlert, Telescope } from "lucide-react";
import { getAllLessons, getEveryLesson, getLesson } from "@/lib/lessons";
import { TryItSort } from "@/components/lesson/try-it-sort";
import { Quiz } from "@/components/lesson/quiz";
import { LessonWidget } from "@/components/lesson/widgets/lesson-widget";
import { Badge } from "@/components/ui/badge";
import { DoneBanner, LockGate, NextNav, OnlyWhenOpen, SuggestedFirst } from "@/components/progress/lock";
import { chainFor, nextAfter } from "@/lib/locks";
import { getUnit, getUnits, rewardUnits } from "@/lib/units";
import { LessonTester } from "@/components/lesson/lesson-tester";
import { GoDeeper } from "@/components/rewards/go-deeper";
import { LessonEndSheet } from "@/components/lesson/lesson-end-sheet";
import { upNextFor } from "@/lib/day2";
import { getVaultWords } from "@/lib/glossary";
import { allBadges, maxPoints } from "@/lib/rewards";

// Every lesson page is built ahead of time. Unknown lesson addresses show "not found".
export const dynamicParams = false;

export function generateStaticParams() {
  return getEveryLesson().map((l) => ({ slug: l.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lesson = getLesson((await params).slug);
  return lesson ? { title: lesson.title, description: lesson.summary, robots: { index: false, follow: false } } : {}; // course content: not in search (see app/robots.txt)
}

/**
 * Lesson HTML comes from our own markdown files in the repo (trusted content).
 * A widget placed with a <!-- widget: ... --> line arrives as <!--placed:id--> and is shown right there.
 */
function Markdown({ html, widgets }: { html: string; widgets?: Record<string, React.ReactNode> }) {
  const parts = html.split(/<!--placed:([^>]+?)-->/);
  if (parts.length === 1) return <div className="prose-lesson" dangerouslySetInnerHTML={{ __html: html }} />;
  return (
    <div className="flex flex-col gap-6">
      {parts.map((p, i) =>
        i % 2 ? (
          <div key={i} className="text-base">{widgets?.[p]}</div>
        ) : (
          p.trim() && <div key={i} className="prose-lesson" dangerouslySetInnerHTML={{ __html: p }} />
        )
      )}
    </div>
  );
}

export default async function LessonPage({ params }: Props) {
  const lesson = getLesson((await params).slug);
  if (!lesson) notFound();
  const unit = getUnit(lesson.unit);
  // Sorts and widgets appear in the order their keys are written in the lesson file.
  type Block = { pos: number; key: string; node: React.ReactNode };
  const blocks = (place: "try" | "breaks"): Block[] => {
    const sort = place === "try" ? lesson.tryIt : lesson.breaksSort;
    const list: Block[] = lesson.widgets
      .filter((w) => w.place === place)
      .map((w) => ({
        pos: w.pos,
        key: w.id,
        node:
          w.kind === "scamTester" ? (
            unit?.tester ? <LessonTester key={w.id} data={w} c={unit.tester} done={unit.done} label={lesson.label} /> : null
          ) : (
            <LessonWidget key={w.id} data={w} />
          ),
      }));
    if (sort) list.push({ pos: sort.pos, key: `sort-${place}`, node: <TryItSort key={`sort-${place}`} tryIt={sort} place={place} /> });
    return list.sort((a, b) => a.pos - b.pos);
  };
  // Widgets placed inside a section by a marker line show there, not in their usual place.
  const all = [...blocks("try"), ...blocks("breaks")];
  const placedNodes = Object.fromEntries(all.filter((b) => lesson.placed[b.key]).map((b) => [b.key, b.node]));
  const inPlace = (place: "try" | "breaks") => blocks(place).filter((b) => !lesson.placed[b.key]);

  const chain = chainFor(lesson.requires);
  // Adults can open units 3 and 4 early (Brief #34): the note lists this lesson's own needed lessons, in course order.
  const direct = chain.filter((c) => lesson.requires.includes(c.n)).map(({ n, label }) => ({ n, label }));
  // Drafts (test pages) aren't part of the lesson order, so they get no "Next" button.
  const next = lesson.draft ? null : nextAfter(lesson.order);
  // Lesson-end sheet: this lesson's vault words, its unit's badge progress, and the next step.
  const vault = getVaultWords();
  const unitInfo = getUnit(lesson.unit ?? undefined);
  const unitList = rewardUnits();
  const badges = allBadges(unitList);
  const shownLessons = new Set(unitList.flatMap((u) => u.lessons));
  const maxXp = maxPoints(unitList, { tester: getUnits().some((u) => u.tester), deeperLessons: getAllLessons().filter((l) => shownLessons.has(l.order) && l.goDeeper).length });
  const endSheet = (
    <LessonEndSheet
      lesson={{ n: lesson.order, label: lesson.label, summary: lesson.summary }}
      words={vault.filter((w) => w.lesson === lesson.order).map((w) => ({ term: w.term, short: w.short }))}
      wordLessons={vault.map((w) => w.lesson)}
      unit={unitInfo ? { unit: unitInfo.unit, title: unitInfo.title, lessons: unitInfo.lessons, badge: badges.find((b) => b.id === `unit-${unitInfo.unit}`) ?? null } : null}
      badges={badges}
      next={next ? { href: next.href, label: next.label } : null}
      maxXp={maxXp}
      deeper={!!lesson.goDeeper}
      upNext={upNextFor(lesson.order, getAllLessons())}
    />
  );

  const content = (
    <>
      {/* (a) Hands-on first */}
      {inPlace("try").map((b) => b.node)}

      {/* (b) One core idea */}
      {lesson.coreIdea && (
        <section aria-labelledby="core-idea-title">
          <h2 id="core-idea-title" className="text-[21px] font-bold leading-7">The core idea</h2>
          <div className="mt-3 text-lg"><Markdown widgets={placedNodes} html={lesson.coreIdea} /></div>
        </section>
      )}

      {/* (c) How it breaks. A lesson can give the box its own heading (breaksHeading) when "How it breaks" would
          give away the activity inside it; then the box is neutral (no warning icon or colour). Otherwise as before. */}
      {lesson.howItBreaks && (
        <section
          aria-labelledby="breaks-title"
          {...(lesson.breaksHeading ? { "data-breaks-neutral": "" } : {})}
          className={lesson.breaksHeading ? "max-w-[calc(var(--measure)+3rem)] rounded-lg border-[1.5px] border-line-strong bg-card p-4 sm:p-6" : "max-w-[calc(var(--measure)+3rem)] rounded-lg border-[1.5px] border-retry bg-retry-soft p-4 sm:p-6"}
        >
          <h2 id="breaks-title" className="flex items-center gap-2 text-[21px] font-bold leading-7">
            {lesson.breaksHeading ? (
              <>
                <Compass aria-hidden="true" className="size-5 text-primary" /> {lesson.breaksHeading}
              </>
            ) : (
              <>
                <TriangleAlert aria-hidden="true" className="size-5 text-retry" /> How it breaks
              </>
            )}
          </h2>
          <div className="mt-3"><Markdown widgets={placedNodes} html={lesson.howItBreaks} /></div>
        </section>
      )}

      {/* breaksSort and widgets placed with "place: breaks" sit right after the How it breaks text */}
      {inPlace("breaks").map((b) => b.node)}

      {/* (e) Optional extra reading — closed by default. It sits just above the quiz (Itai, Dec 4). */}
      {lesson.goDeeper && (
        <GoDeeper lesson={lesson.order} next={lesson.quiz.length > 0 ? { href: "#quiz-title", label: "Next: Quick check" } : next ? { href: next.href, label: next.label } : null} className="group scroll-mt-20 max-w-[calc(var(--measure)+3rem)] rounded-lg border-[1.5px] border-dashed border-line-strong bg-card p-4 sm:p-6">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-sm font-display text-lg font-bold [&::-webkit-details-marker]:hidden">
            <Telescope aria-hidden="true" className="size-5 text-primary" />
            Go deeper <span className="text-sm font-normal text-muted-foreground">(optional)</span>
            <span aria-hidden="true" className="ml-auto text-muted-foreground transition-transform group-open:rotate-45">+</span>
          </summary>
          <div className="mt-3"><Markdown widgets={placedNodes} html={lesson.goDeeper} /></div>
        </GoDeeper>
      )}

      {/* (d) Quiz */}
      {lesson.quiz.length > 0 && <Quiz questions={lesson.quiz} lesson={lesson.order} />}
      {lesson.quiz.length > 0 && endSheet}

      {/* Optional box after the quiz (e.g. a hands-on next step) */}
      {lesson.afterQuiz && (
        <section aria-labelledby="after-quiz-title" className="max-w-[calc(var(--measure)+3rem)] rounded-lg border-2 border-primary bg-card p-4 shadow-card sm:p-6">
          <h2 id="after-quiz-title" className="flex items-center gap-2 text-[21px] font-bold leading-7">
            <Footprints aria-hidden="true" className="size-5 text-primary" /> Next step
          </h2>
          <div className="mt-3"><Markdown widgets={placedNodes} html={lesson.afterQuiz} /></div>
        </section>
      )}

      {/* Next lesson in order (or project 1 after the last lesson) */}
      {next && <NextNav {...next} />}
    </>
  );

  return (
    <article className="flex flex-col gap-8 sm:gap-[var(--space-section)]">
      {/* Shuffled card lists stay hidden until the browser picks their order; without JavaScript, show them as written. */}
      <noscript dangerouslySetInnerHTML={{ __html: "<style>.js-shuffle{visibility:visible!important}</style>" }} />
      {/* Compact header so the "Try it" activity is on the first screen */}
      <header>
        <Link href="/course" className="inline-flex min-h-11 items-center gap-1 rounded-sm text-sm font-bold text-brand-ink underline underline-offset-4 hover:no-underline">
          <ArrowLeft aria-hidden="true" className="size-4" /> Course map
        </Link>
        <p className="mt-3 flex flex-wrap items-center gap-2 text-[13px] font-semibold tracking-[0.02em] text-muted-foreground">
          {/* Gold eyebrow pill "UNIT 1 · 1.1"; screen readers hear "Lesson 1.1". */}
          <span className="rounded-pill bg-highlight px-2.5 py-0.5 font-extrabold tracking-[0.06em] text-on-gold">
            <span className="sr-only">Lesson {lesson.label}</span>
            <span aria-hidden="true">{lesson.unit ? `UNIT ${unitInfo?.position ?? lesson.unit} · ` : ""}{lesson.label}</span>
          </span>
          <Clock aria-hidden="true" className="size-4" />
          <span>{lesson.minutes} min</span>
          {!lesson.draft && <span className="rounded-pill bg-progress-soft px-2.5 py-0.5 font-extrabold text-gold ring-1 ring-inset ring-gold/50">+10 XP</span>}
        </p>
        {lesson.premium && (
          <Badge variant="premium" className="mt-2">
            <Crown aria-hidden="true" className="size-3.5" /> Premium · free in beta
          </Badge>
        )}
        {lesson.draft && (
          <Badge variant="placeholder" className="mt-2">
            Draft: test page, not on the home page
          </Badge>
        )}
        <h1 className="mt-1 text-[28px] font-extrabold leading-9 sm:text-3xl">{lesson.title}</h1>
        <DoneBanner lesson={lesson.order} className="mt-3" />
        {direct.length > 0 && <SuggestedFirst lesson={lesson.order} direct={direct} className="mt-3" />}
        {lesson.intro &&
          (chain.length > 0 ? (
            <OnlyWhenOpen chain={chain.map((c) => c.n)} lesson={lesson.order}>
              <div className="mt-3"><Markdown widgets={placedNodes} html={lesson.intro} /></div>
            </OnlyWhenOpen>
          ) : (
            <div className="mt-3"><Markdown widgets={placedNodes} html={lesson.intro} /></div>
          ))}
      </header>

      {chain.length > 0 ? (
        <LockGate chain={chain} kind="lesson" lesson={lesson.order}>
          {content}
        </LockGate>
      ) : (
        content
      )}
    </article>
  );
}
