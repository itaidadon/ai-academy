"use client";

import Link from "next/link";
import { ArrowRight, Lock } from "lucide-react";
import { useDoneLessons } from "@/lib/progress-client";
import { missingLessons } from "@/lib/progress";
import type { Needed } from "@/lib/locks";

/**
 * Home lab card button. While the lab's first lesson is locked it says so ("Unlocks after 2.1 and 2.4",
 * its own direct "requires", which need the rest first) and offers a preview; once open, "Open the lab".
 */
export function LabCardAction({ href, chain, direct }: { href: string; chain: Needed[]; direct: Needed[] }) {
  const done = useDoneLessons();
  const locked = !!done && missingLessons(chain.map((c) => c.n), done).length > 0;
  const waiting = done ? direct.filter((d) => !done.includes(d.n)).map((d) => d.label) : [];
  // A direct lesson can be done while an earlier one isn't (old progress); then name the first missing one.
  const firstMissing = done ? chain.find((c) => !done.includes(c.n))?.label : undefined;
  const names = waiting.length ? waiting : firstMissing ? [firstMissing] : [];
  return (
    <>
      {locked && (
        <p className="mt-3 flex items-center gap-1.5 text-sm font-bold text-muted-foreground">
          <Lock aria-hidden="true" className="size-4 shrink-0" />
          Unlocks after {names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : names[0]}
        </p>
      )}
      <p className="mt-4">
        <Link
          href={href}
          className="group inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-md border-[1.5px] border-line-strong bg-surface-raised px-5 font-bold hover:bg-muted"
        >
          {locked ? "Preview the lab" : "Open the lab"} <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-1" />
        </Link>
      </p>
    </>
  );
}
