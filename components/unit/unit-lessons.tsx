"use client";

import Link from "next/link";
import { Check, Lock } from "lucide-react";
import { useLockView } from "@/lib/audience-client";
import type { Needed } from "@/lib/locks";
import { cn } from "@/lib/utils";

export type UnitLesson = { n: number; label: string; title: string; slug: string; chain: Needed[] };

/** Unit summary: the unit's lessons, each a 44px+ link, with a check on the ones done on this device. */
export function UnitLessons({ lessons }: { lessons: UnitLesson[] }) {
  // Adults open units 3 and 4 early (Brief #34), so those lessons show no lock for them.
  const view = useLockView();
  const done = view?.done ?? null;
  return (
    <ol className="mt-2 grid gap-1">
      {lessons.map((l) => {
        const isDone = !!done?.includes(l.n);
        const locked = !!view && !isDone && view.chainOf(l.n, l.chain).some((c) => !view.done.includes(c.n));
        return (
          <li key={l.n}>
            <Link href={`/lessons/${l.slug}`} className="group flex min-h-11 items-center gap-3 rounded-md px-1 py-1 hover:bg-surface-raised">
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-pill text-[13px] font-extrabold",
                  isDone ? "bg-success-soft text-success" : locked ? "border-[1.5px] border-dashed border-line-strong text-ink-faint" : "border-[1.5px] border-line-strong"
                )}
              >
                {isDone ? <Check className="size-4" strokeWidth={3} /> : locked ? <Lock className="size-3.5" /> : l.label}
              </span>
              <span className={cn("font-semibold underline-offset-4 group-hover:underline", locked && "text-muted-foreground")}>
                {l.label} {l.title}
                {isDone && <span className="sr-only"> (done)</span>}
                {locked && <span className="sr-only"> (locked)</span>}
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
