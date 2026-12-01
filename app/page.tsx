import Link from "next/link";
import { Clock, Crown } from "lucide-react";
import { getAllProjects } from "@/lib/projects";
import { Badge } from "@/components/ui/badge";
import { CardCheck, CardStatus, ProgressSummary } from "@/components/progress/lock";
import { getAllLessons, getRequiresMap } from "@/lib/lessons";
import { P1_KEY, fullChain } from "@/lib/progress";

export default function HomePage() {
  const lessons = getAllLessons();
  const projects = getAllProjects();
  const map = getRequiresMap();
  const p1 = projects.find((p) => p.slug.startsWith("p1-") && p.tester);

  return (
    <>
      <section className="max-w-[var(--measure)]">
        <Badge variant="progress">Free lessons</Badge>
        <h1 className="mt-4 text-2xl font-extrabold sm:text-3xl">
          Understand AI by <span className="underline decoration-progress decoration-[6px] underline-offset-4">trying it</span>.
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Short lessons that start with something to do, not a wall of text. About 5 minutes each.
        </p>
        <ProgressSummary
          lessons={lessons.map((l) => l.order)}
          project={p1 ? { label: `Project ${p1.order}`, storageKey: P1_KEY, doneCount: p1.done.length } : undefined}
        />
      </section>

      <section aria-labelledby="lessons-title" className="mt-12">
        <h2 id="lessons-title" className="text-xl font-bold">Lessons</h2>
        <ol className="mt-4 grid gap-4 sm:grid-cols-2">
          {lessons.map((lesson) => (
            <li key={lesson.slug}>
              <Link
                href={`/lessons/${lesson.slug}`}
                className="group flex h-full flex-col rounded-lg border bg-card p-5 shadow-card transition-colors hover:border-primary sm:p-6"
              >
                <span className="flex items-center gap-3 text-sm text-muted-foreground">
                  <span className="flex size-8 items-center justify-center rounded-pill bg-secondary font-bold text-secondary-foreground">
                    {lesson.order}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock aria-hidden="true" className="size-4" />
                    {lesson.minutes} min
                  </span>
                  <CardCheck lesson={lesson.order} />
                </span>
                <span className="mt-3 font-display text-lg font-bold">{lesson.title}</span>
                {lesson.summary && <span className="mt-1 text-muted-foreground">{lesson.summary}</span>}
                <CardStatus lesson={lesson.order} chain={fullChain(lesson.requires, map)} cta="Start lesson" doneCta="Redo lesson" />
              </Link>
            </li>
          ))}
        </ol>
        {lessons.length === 0 && <p className="mt-4 text-muted-foreground">No lessons yet.</p>}
      </section>

      {projects.length > 0 && (
        <section aria-labelledby="projects-title" className="mt-12">
          <h2 id="projects-title" className="text-xl font-bold">Projects</h2>
          <p className="mt-1 text-muted-foreground">Longer, hands-on builds. Premium projects are free during the beta.</p>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2">
            {projects.map((p) => (
              <li key={p.slug}>
                <Link
                  href={`/projects/${p.slug}`}
                  className="group flex h-full flex-col rounded-lg border-2 border-progress bg-card p-5 shadow-card transition-colors hover:border-primary sm:p-6"
                >
                  <span className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                    {p.premium && (
                      <Badge variant="progress">
                        <Crown aria-hidden="true" className="size-3.5" /> Premium · free in beta
                      </Badge>
                    )}
                    <span className="flex items-center gap-1">
                      <Clock aria-hidden="true" className="size-4" /> {p.minutesLabel} min
                    </span>
                  </span>
                  <span className="mt-3 font-display text-lg font-bold">{p.title}</span>
                  <span className="mt-1 text-muted-foreground">{p.summary}</span>
                  <CardStatus chain={fullChain(p.requires, map)} cta="Start project" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
