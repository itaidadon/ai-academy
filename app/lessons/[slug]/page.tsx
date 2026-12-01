import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, TriangleAlert, Telescope } from "lucide-react";
import { getEveryLesson, getLesson } from "@/lib/lessons";
import { TryItSort } from "@/components/lesson/try-it-sort";
import { Quiz } from "@/components/lesson/quiz";
import { LessonWidget } from "@/components/lesson/widgets/lesson-widget";
import { Badge } from "@/components/ui/badge";

// Every lesson page is built ahead of time. Unknown lesson addresses show "not found".
export const dynamicParams = false;

export function generateStaticParams() {
  return getEveryLesson().map((l) => ({ slug: l.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lesson = getLesson((await params).slug);
  return lesson ? { title: lesson.title, description: lesson.summary, ...(lesson.draft ? { robots: { index: false } } : {}) } : {};
}

/** Lesson HTML comes from our own markdown files in the repo (trusted content). */
function Markdown({ html }: { html: string }) {
  return <div className="prose-lesson" dangerouslySetInnerHTML={{ __html: html }} />;
}

export default async function LessonPage({ params }: Props) {
  const lesson = getLesson((await params).slug);
  if (!lesson) notFound();
  const tryWidgets = lesson.widgets.filter((w) => w.place === "try");
  const breakWidgets = lesson.widgets.filter((w) => w.place === "breaks");

  return (
    <article className="flex flex-col gap-8 sm:gap-[var(--space-section)]">
      {/* Compact header so the "Try it" activity is on the first screen */}
      <header>
        <Link href="/" className="inline-flex items-center gap-1 rounded-sm text-sm font-semibold text-primary hover:underline">
          <ArrowLeft aria-hidden="true" className="size-4" /> All lessons
        </Link>
        <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
          <span>Lesson {lesson.order}</span>
          <span aria-hidden="true">·</span>
          <Clock aria-hidden="true" className="size-4" />
          <span>{lesson.minutes} min</span>
        </p>
        {lesson.draft && (
          <Badge variant="placeholder" className="mt-2">
            Draft: test page, not on the home page
          </Badge>
        )}
        <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">{lesson.title}</h1>
        {lesson.intro && <div className="mt-3"><Markdown html={lesson.intro} /></div>}
      </header>

      {/* (a) Hands-on first */}
      {lesson.tryIt && <TryItSort tryIt={lesson.tryIt} />}
      {tryWidgets.map((w) => (
        <LessonWidget key={w.id} data={w} />
      ))}

      {/* (b) One core idea */}
      {lesson.coreIdea && (
        <section aria-labelledby="core-idea-title">
          <h2 id="core-idea-title" className="text-xl font-bold">The core idea</h2>
          <div className="mt-3 text-lg"><Markdown html={lesson.coreIdea} /></div>
        </section>
      )}

      {/* (c) How it breaks */}
      {lesson.howItBreaks && (
        <section aria-labelledby="breaks-title" className="max-w-[calc(var(--measure)+3rem)] rounded-lg border-l-4 border-retry bg-retry-soft p-5 sm:p-6">
          <h2 id="breaks-title" className="flex items-center gap-2 text-xl font-bold">
            <TriangleAlert aria-hidden="true" className="size-5 text-retry" /> How it breaks
          </h2>
          <div className="mt-3"><Markdown html={lesson.howItBreaks} /></div>
        </section>
      )}

      {/* breaksSort and widgets placed with "place: breaks" sit right after the How it breaks text */}
      {lesson.breaksSort && <TryItSort tryIt={lesson.breaksSort} place="breaks" />}
      {breakWidgets.map((w) => (
        <LessonWidget key={w.id} data={w} />
      ))}

      {/* (d) Quiz */}
      {lesson.quiz.length > 0 && <Quiz questions={lesson.quiz} />}

      {/* (e) Optional extra reading — closed by default */}
      {lesson.goDeeper && (
        <details className="group max-w-[calc(var(--measure)+3rem)] rounded-lg border-2 border-dashed bg-card p-5 sm:p-6">
          <summary className="flex cursor-pointer list-none items-center gap-2 rounded-sm font-display text-lg font-bold [&::-webkit-details-marker]:hidden">
            <Telescope aria-hidden="true" className="size-5 text-primary" />
            Go deeper <span className="text-sm font-normal text-muted-foreground">(optional)</span>
            <span aria-hidden="true" className="ml-auto text-muted-foreground transition-transform group-open:rotate-45">+</span>
          </summary>
          <div className="mt-3"><Markdown html={lesson.goDeeper} /></div>
        </details>
      )}
    </article>
  );
}
