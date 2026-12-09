import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen, Crown, Hammer, Lightbulb, MoveRight } from "lucide-react";
import { getUnitBySlug, getUnits } from "@/lib/units";
import { getAllLessons } from "@/lib/lessons";
import { neededFor, nextAfterUnit } from "@/lib/locks";
import { Quiz } from "@/components/lesson/quiz";
import { NextNav, UnitProgress } from "@/components/progress/lock";
import { BuiltText } from "@/components/unit/built-text";
import { UnitWords } from "@/components/unit/unit-words";
import { UnitLessons } from "@/components/unit/unit-lessons";
import { LearnedHeading, UnitIntro } from "@/components/unit/unit-stage";
import { getVaultWords } from "@/lib/glossary";
import { Badge } from "@/components/ui/badge";

// One summary page per unit, built ahead of time: /units/<slug>, like /units/how-ai-learns.
// Old number addresses (/units/3) redirect here (next.config.ts).
export const dynamicParams = false;

export function generateStaticParams() {
  return getUnits().map((u) => ({ unit: u.slug }));
}

type Props = { params: Promise<{ unit: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const u = getUnitBySlug((await params).unit);
  return u ? { title: `Unit ${u.position} summary: ${u.title}`, robots: { index: false, follow: false } } : {};
}

/** Summary HTML comes from our own markdown files in the repo (trusted content). */
function Markdown({ html }: { html: string }) {
  return <div className="prose-lesson" dangerouslySetInnerHTML={{ __html: html }} />;
}

export default async function UnitSummaryPage({ params }: Props) {
  const u = getUnitBySlug((await params).unit);
  if (!u) notFound();
  const next = nextAfterUnit(u.unit);
  const lessons = getAllLessons();
  const vault = getVaultWords();
  const first = lessons.find((l) => l.order === u.lessons[0])!;
  const start = { href: `/lessons/${first.slug}`, label: first.label };

  return (
    <article className="flex flex-col gap-8 sm:gap-[var(--space-section)]">
      <header>
        <Link href="/course" className="inline-flex min-h-11 items-center gap-1 rounded-sm text-sm font-bold text-brand-ink underline underline-offset-4 hover:no-underline">
          <ArrowLeft aria-hidden="true" className="size-4" /> Course map
        </Link>
        <div className="mt-3 flex flex-col gap-2 rounded-lg bg-brand-soft p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-muted-foreground">Unit {u.position} summary</p>
          {u.premium && (
            <Badge variant="premium">
              <Crown aria-hidden="true" className="size-3.5" /> Premium · free in beta
            </Badge>
          )}
        </div>
        <h1 className="text-[26px] font-extrabold leading-8 sm:text-3xl">{u.title}</h1>
        <UnitIntro position={u.position} lessons={u.lessons} />
        <UnitProgress lessons={u.lessons} />
        </div>
      </header>

      <section aria-labelledby="lessons-title" className="max-w-[calc(var(--measure)+3rem)] rounded-lg border bg-card p-4 shadow-card sm:p-6">
        <h2 id="lessons-title" className="text-[21px] font-bold leading-7">
          Lessons
        </h2>
        <UnitLessons
          lessons={lessons
            .filter((l) => u.lessons.includes(l.order))
            .map((l) => ({ n: l.order, label: l.label, title: l.title, slug: l.slug, chain: neededFor(l.requires) }))}
        />
      </section>

      {u.learned && (
        <section aria-labelledby="learned-title" className="max-w-[calc(var(--measure)+3rem)] rounded-lg border bg-card p-4 shadow-card sm:p-6">
          <h2 id="learned-title" className="flex items-center gap-2 text-[21px] font-bold leading-7">
            <Lightbulb aria-hidden="true" className="size-5 text-primary" /> <LearnedHeading lessons={u.lessons} />
          </h2>
          <div className="mt-3">
            <Markdown html={u.learned} />
          </div>
        </section>
      )}

      {u.built && (
        <section aria-labelledby="built-title" className="max-w-[calc(var(--measure)+3rem)] rounded-lg border-2 border-gold bg-progress-soft p-5 sm:p-6">
          <h2 id="built-title" className="flex items-center gap-2 text-[21px] font-bold leading-7">
            <Hammer aria-hidden="true" className="size-5" /> What you built
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">Your own numbers, from this device.</p>
          <div className="mt-3">
            <BuiltText html={u.built} lessons={u.lessons} tester={u.tester} doneCount={u.done.length} start={start} />
          </div>
        </section>
      )}

      {u.recap.length > 0 && <Quiz questions={u.recap} title="Recap check" completeText={`All ${u.recap.length} right. Nice recap!`} />}

      {u.words.length > 0 && (
        <section aria-labelledby="words-title" className="max-w-[calc(var(--measure)+3rem)] rounded-lg border bg-card p-4 shadow-card sm:p-6">
          <h2 id="words-title" className="flex items-center gap-2 text-[21px] font-bold leading-7">
            <BookOpen aria-hidden="true" className="size-5 text-primary" /> Words from this unit
          </h2>
          <UnitWords
            words={u.words.map((w) => {
              // The vault word with the same name says which lesson teaches it.
              const v = vault.find((x) => x.term.toLowerCase() === w.term.toLowerCase());
              const l = v ? lessons.find((x) => x.order === v.lesson) : undefined;
              return { ...w, lesson: l ? l.order : null, label: l ? l.label : null, slug: l ? l.slug : null };
            })}
          />
          <p className="mt-3">
            <Link href="/vault" className="inline-flex min-h-11 items-center gap-1 rounded-sm font-bold text-brand-ink underline underline-offset-4 hover:no-underline">
              See all your words in the Word vault <MoveRight aria-hidden="true" className="size-4" />
            </Link>
          </p>
        </section>
      )}

      {u.next && (
        <section aria-labelledby="next-title" className="max-w-[calc(var(--measure)+3rem)]">
          <h2 id="next-title" className="flex items-center gap-2 text-[21px] font-bold leading-7">
            <MoveRight aria-hidden="true" className="size-5 text-primary" /> What&apos;s next
          </h2>
          <div className="mt-3">
            <Markdown html={u.next} />
          </div>
        </section>
      )}

      {next ? (
        <NextNav {...next} />
      ) : (
        <p>
          <Link href="/course" className="inline-flex min-h-11 items-center gap-1 rounded-sm font-bold text-brand-ink underline underline-offset-4 hover:no-underline">
            <ArrowLeft aria-hidden="true" className="size-4" /> Course map
          </Link>
        </p>
      )}
    </article>
  );
}
