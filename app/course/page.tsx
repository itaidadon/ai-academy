import type { Metadata } from "next";
import Link from "next/link";
import { Clock, Crown } from "lucide-react";
import { getAllProjects } from "@/lib/projects";
import { getAllLessons } from "@/lib/lessons";
import { getUnit, getUnits, p1Redirect } from "@/lib/units";
import { neededFor } from "@/lib/locks";
import { Badge } from "@/components/ui/badge";
import { CardStatus } from "@/components/progress/lock";
import { CourseMap, type MapUnit } from "@/components/course/course-map";
import { FeedbackCard } from "@/components/course/feedback-card";
import { feedbackFormUrl } from "@/lib/links";
import { TEST_BUILD } from "@/lib/build-info";

export const metadata: Metadata = {
  title: "Course map",
  description: "Every lesson on one path: what you've done, where you are, and what's next.",
  robots: { index: false, follow: false },
};

export default function CoursePage() {
  const lessons = getAllLessons();
  const units = getUnits();
  // Project 1 now lives in unit 3's lessons when they exist; its old page redirects there.
  const p1Moved = p1Redirect() !== null;
  const projects = getAllProjects().filter((p) => !(p1Moved && p.slug.startsWith("p1-")));
  const map: MapUnit[] = units.map((u) => ({
    unit: u.unit,
    position: u.position,
    slug: u.slug,
    title: u.title,
    blurb: u.blurb ?? "",
    premium: u.premium,
    releaseOn: u.releaseOn,
    suggestedFirst: u.suggestedFirst.flatMap((n) => {
      const s = getUnit(n);
      return s ? [{ unit: n, position: s.position, title: s.title }] : [];
    }),
    lessons: lessons
      .filter((l) => l.unit === u.unit)
      .map((l) => ({ n: l.order, label: l.label, title: l.title, slug: l.slug, minutes: l.minutes, summary: l.summary ?? "", chain: neededFor(l.requires) })),
  }));

  return (
    <article className="mx-auto max-w-2xl lg:max-w-none">
      <CourseMap units={map}>
        {units.length === 0 && <p className="mt-12 text-muted-foreground">No lessons yet.</p>}

      {projects.length > 0 && (
        <section aria-labelledby="projects-title" className="mt-12">
          <h2 id="projects-title" className="text-xl font-bold">Projects</h2>
          <p className="mt-1 text-muted-foreground">Longer, hands-on builds. Premium projects are free during the beta.</p>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2">
            {projects.map((p) => (
              <li key={p.slug}>
                <Link
                  href={`/projects/${p.slug}`}
                  className="group flex h-full flex-col rounded-lg border-2 border-gold bg-card p-4 shadow-card transition-colors hover:border-primary sm:p-6"
                >
                  <span className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                    {p.premium && (
                      <Badge variant="premium">
                        <Crown aria-hidden="true" className="size-3.5" /> Premium · free in beta
                      </Badge>
                    )}
                    <span className="flex items-center gap-1">
                      <Clock aria-hidden="true" className="size-4" /> {p.minutesLabel} min
                    </span>
                  </span>
                  <span className="mt-3 font-display text-lg font-bold">{p.title}</span>
                  <span className="mt-1 text-muted-foreground">{p.summary}</span>
                  <CardStatus chain={neededFor(p.requires)} cta="Start project" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
        <FeedbackCard url={feedbackFormUrl(undefined, TEST_BUILD)} />
      </CourseMap>
    </article>
  );
}
