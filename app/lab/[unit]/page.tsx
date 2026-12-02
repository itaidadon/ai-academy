import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Crown } from "lucide-react";
import { getUnit } from "@/lib/units";
import { getAllLessons } from "@/lib/lessons";
import { neededFor } from "@/lib/locks";
import { labUnits } from "@/lib/lab";
import { Badge } from "@/components/ui/badge";
import { NewTag } from "@/components/progress/new-this-week";
import { ProjectLab } from "@/components/lab/project-lab";

// One Lab page per unit whose lessons have lab steps: /lab/4.
export const dynamicParams = false;

export function generateStaticParams() {
  return labUnits().map((n) => ({ unit: String(n) }));
}

type Props = { params: Promise<{ unit: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const u = getUnit(Number((await params).unit));
  return u ? { title: `Weekly Project Lab: ${u.title}`, robots: { index: false, follow: false } } : {};
}

export default async function LabPage({ params }: Props) {
  const n = Number((await params).unit);
  const u = getUnit(n);
  if (!u || !labUnits().includes(n)) notFound();
  const lessons = getAllLessons()
    .filter((l) => l.unit === n)
    .map((l) => ({ n: l.order, label: l.label, title: l.title, slug: l.slug, minutes: l.minutes, chain: neededFor(l.requires), lab: l.labSteps }));

  return (
    <article className="mx-auto max-w-2xl">
      <Link href="/course" className="inline-flex min-h-11 items-center gap-1 rounded-sm text-sm font-bold text-brand-ink underline underline-offset-4 hover:no-underline">
        <ArrowLeft aria-hidden="true" className="size-4" /> Course map
      </Link>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {u.premium && (
          <Badge variant="premium">
            <Crown aria-hidden="true" className="size-3.5" /> Premium · free in beta
          </Badge>
        )}
        <NewTag releaseOn={u.releaseOn} />
      </div>
      <p className="mt-3 text-[13px] font-bold uppercase tracking-[0.08em] text-muted-foreground">Weekly Project Lab · Unit {u.unit}</p>
      <h1 className="mt-1 text-[28px] font-extrabold leading-9 sm:text-3xl">{u.title}</h1>
      {u.blurb && <p className="mt-2 text-muted-foreground">{u.blurb}</p>}
      <ProjectLab lessons={lessons} />
    </article>
  );
}
