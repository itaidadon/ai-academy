import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, Crown, ListChecks, Telescope } from "lucide-react";
import { getEveryProject, getProject } from "@/lib/projects";
import { getEveryLesson } from "@/lib/lessons";
import { DoneChecklist, ScamTester, StepActions } from "@/components/project/scam-tester";
import { Badge } from "@/components/ui/badge";
import { LockGate } from "@/components/progress/lock";
import { chainFor } from "@/lib/locks";
import { appText } from "@/components/native/app-text";
import { APP_PAGE_TEXT as T } from "@/lib/app-strings";

export const dynamicParams = false;

export function generateStaticParams() {
  return getEveryProject().map((p) => ({ slug: p.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = getProject((await params).slug);
  return p ? { title: p.title, description: p.summary, robots: { index: false, follow: false } } : {};
}

/** Project HTML comes from our own markdown files in the repo (trusted content). */
function Markdown({ html }: { html: string }) {
  return <div className="prose-lesson" dangerouslySetInnerHTML={{ __html: html }} />;
}

// Sections after the steps that are reference material start closed.
const CLOSED = new Set(["troubleshooting", "extension ideas"]);

export default async function ProjectPage({ params }: Props) {
  const p = getProject((await params).slug);
  if (!p) notFound();
  const lessons = getEveryLesson();
  const prereq = p.requires.map((n) => lessons.find((l) => l.order === n)).filter(Boolean);
  const chain = chainFor(p.requires);

  const content = (
    <>

      {p.before.map((s) => (
        <section key={s.title} aria-label={s.title}>
          <h2 className="text-xl font-bold">{s.title}</h2>
          <div className="mt-3">
            <Markdown html={s.html} />
          </div>
        </section>
      ))}

      {p.tester && (
        <section aria-labelledby="done-title">
          <h2 id="done-title" className="flex items-center gap-2 text-xl font-bold">
            <ListChecks aria-hidden="true" className="size-5 text-primary" /> Done checklist
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{appText("Tick each one when you've done it. Saved in this browser.", T.projectChecklist.app)}</p>
          <div className="mt-3 max-w-[calc(var(--measure)+3rem)]">
            <DoneChecklist c={p.tester} done={p.done} />
          </div>
        </section>
      )}

      {/* Steps on the left; the tester stays in view on the right on wide screens. */}
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-start">
        <ol className="grid min-w-0 gap-6">
          {p.steps.map((s) => (
            <li key={s.id} id={`step-${s.n}`} className="scroll-mt-4 rounded-lg border bg-card p-4 shadow-card sm:p-5">
              <h2 className="text-lg font-bold sm:text-xl">{s.title}</h2>
              <div className="mt-3">
                <Markdown html={s.html} />
              </div>
              {p.tester && s.sample && <StepActions c={p.tester} done={p.done} sample={s.sample} stepId={s.id} />}
              {p.tester && (
                <p className="mt-3">
                  <a href="#scam-tester" className="text-sm font-bold text-brand-ink underline underline-offset-2 lg:hidden">
                    Go to the tester
                  </a>
                </p>
              )}
            </li>
          ))}
        </ol>
        {p.tester && (
          <div className="lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:overflow-y-auto">
            <ScamTester c={p.tester} done={p.done} />
          </div>
        )}
      </div>

      {p.after.map((s) =>
        CLOSED.has(s.title.toLowerCase()) ? (
          <details key={s.title} className="group max-w-[calc(var(--measure)+3rem)] rounded-lg border-[1.5px] border-dashed border-line-strong bg-card p-4 sm:p-6">
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-sm font-display text-lg font-bold [&::-webkit-details-marker]:hidden">
              <Telescope aria-hidden="true" className="size-5 text-primary" /> {s.title}
              <span aria-hidden="true" className="ml-auto text-muted-foreground transition-transform group-open:rotate-45">+</span>
            </summary>
            <div className="mt-3">
              <Markdown html={s.html} />
            </div>
          </details>
        ) : (
          <section key={s.title} aria-label={s.title}>
            <h2 className="text-xl font-bold">{s.title}</h2>
            <div className="mt-3">
              <Markdown html={s.html} />
            </div>
          </section>
        )
      )}
    </>
  );

  return (
    <article className="flex flex-col gap-8 sm:gap-10">
      <header>
        <Link href="/" className="inline-flex min-h-11 items-center gap-1 rounded-sm text-sm font-bold text-brand-ink underline underline-offset-4 hover:no-underline">
          <ArrowLeft aria-hidden="true" className="size-4" /> Home
        </Link>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          {p.premium && (
            <Badge variant="premium">
              <Crown aria-hidden="true" className="size-3.5" /> Premium project · free during the beta
            </Badge>
          )}
          <span className="flex items-center gap-1">
            <Clock aria-hidden="true" className="size-4" /> about {p.minutesLabel} min
          </span>
        </div>
        <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">{p.title}</h1>
        <p className="mt-2 max-w-[var(--measure)] text-lg">{p.summary}</p>
        {prereq.length > 0 && (
          <p className="mt-3 max-w-[var(--measure)] text-sm">
            Builds on:{" "}
            {prereq.map((l, i) => (
              <span key={l!.slug}>
                {i > 0 && ", "}
                <Link href={`/lessons/${l!.slug}`} className="font-bold text-brand-ink underline underline-offset-2">
                  {l!.order}. {l!.title}
                </Link>
              </span>
            ))}
            .
          </p>
        )}
      </header>

      {chain.length > 0 ? (
        <LockGate chain={chain} kind="project">
          {content}
        </LockGate>
      ) : (
        content
      )}
    </article>
  );
}
