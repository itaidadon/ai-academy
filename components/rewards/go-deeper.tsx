"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { emitReward } from "@/lib/rewards-client";
import { prefersLessMotion } from "@/lib/motion";

/** Sent by the lesson-end sheet's "Go deeper first" button: open this lesson's Go deeper and go there. */
export const GO_DEEPER_OPEN = "ai-academy:go-deeper-open";

/**
 * The lesson's "Go deeper" box. Opening it (the learner's own tap, here or on the lesson-end sheet's
 * "Go deeper first" button) is a reward event: +2 XP once per lesson, and the Curious / Deep diver badges.
 * The sheet's button only opens the box; the box's own open event gives the XP, so it can't count twice.
 */
export function GoDeeper({ lesson, className, next, children }: { lesson: number; className?: string; next?: { href: string; label: string } | null; children: React.ReactNode }) {
  const ref = React.useRef<HTMLDetailsElement>(null);
  React.useEffect(() => {
    const open = (ev: Event) => {
      if ((ev as CustomEvent<{ lesson: number }>).detail?.lesson !== lesson) return;
      const d = ref.current;
      if (!d) return;
      d.open = true; // fires "toggle" -> the reward below
      const summary = d.querySelector("summary");
      d.scrollIntoView({ behavior: prefersLessMotion() ? "auto" : "smooth", block: "start" });
      summary?.focus({ preventScroll: true });
    };
    window.addEventListener(GO_DEEPER_OPEN, open);
    return () => window.removeEventListener(GO_DEEPER_OPEN, open);
  }, [lesson]);
  return (
    <details
      ref={ref}
      id="go-deeper"
      className={className}
      onToggle={(e) => {
        if ((e.currentTarget as HTMLDetailsElement).open) emitReward({ kind: "deeper", lesson });
      }}
    >
      {children}
      {next && (
        // The way on, for long Go deeper texts on phones: to the quiz just below (Itai, Dec 4), or, in a
        // lesson without a quiz, the same label as the sheet's Next button ("Next: Lesson 1.2 · …").
        <p className="mt-4 border-t border-border pt-3">
          <Link
            href={next.href}
            onClick={(e) => {
              if (!next.href.startsWith("#")) return;
              // In-page: move focus to the quiz heading too, so keyboard users land there.
              e.preventDefault();
              const h = document.getElementById(next.href.slice(1));
              h?.scrollIntoView({ behavior: prefersLessMotion() ? "auto" : "smooth", block: "start" });
              h?.focus({ preventScroll: true });
            }}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-sm font-bold text-brand-ink underline underline-offset-4 hover:no-underline">
            {next.label} <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
          </Link>
        </p>
      )}
    </details>
  );
}
