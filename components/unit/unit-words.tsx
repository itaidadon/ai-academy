"use client";

import Link from "next/link";
import { Lock } from "lucide-react";
import { useDoneLessons } from "@/lib/progress-client";

export type UnitWord = { term: string; meaning: string; lesson: number | null; label: string | null; slug: string | null };

/**
 * Unit summary: the unit's words. Like the Word vault, a word's meaning shows once its lesson is
 * finished on this device; before that the name shows with "Learn it in 1.7" (a goal, not a secret).
 */
export function UnitWords({ words }: { words: UnitWord[] }) {
  const done = useDoneLessons();
  const isOpen = (w: UnitWord) => w.lesson === null || !!done?.includes(w.lesson);
  const learned = words.filter(isOpen).length;
  return (
    <>
      <p className="mt-1 text-sm font-semibold text-muted-foreground">
        {words.length} words from this unit{done ? ` · ${learned} learned` : ""}
      </p>
      <dl className="mt-2 divide-y divide-border">
        {words.map((w) =>
          done && !isOpen(w) ? (
            <div key={w.term} className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 py-2">
              <dt className="font-bold text-muted-foreground">
                {w.term}
                <span className="sr-only"> (not learned yet)</span>
              </dt>
              <dd>
                <Link
                  href={`/lessons/${w.slug}`}
                  className="inline-flex min-h-11 items-center gap-1 rounded-sm text-sm font-bold text-brand-ink underline underline-offset-4 hover:no-underline"
                >
                  <Lock aria-hidden="true" className="size-3.5" /> Learn it in {w.label}
                </Link>
              </dd>
            </div>
          ) : (
            <div key={w.term} className="py-3">
              <dt className="font-bold">{w.term}</dt>
              <dd className="text-muted-foreground">{w.meaning}</dd>
            </div>
          )
        )}
      </dl>
    </>
  );
}
