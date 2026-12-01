"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Lock, Search } from "lucide-react";
import type { VaultWord } from "@/lib/glossary";
import { useDoneLessons } from "@/lib/progress-client";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export type VaultGroup = { unit: number; title: string; words: (VaultWord & { lessonSlug: string; lessonTitle: string })[] };

/**
 * The Word vault. A word unlocks when its lesson is finished on this device. Locked words show
 * their name and "Unlocks in 2.3"; their meaning stays hidden. Tap a word to open its refresher.
 */
export function VaultList({ groups }: { groups: VaultGroup[] }) {
  const done = useDoneLessons();
  const [query, setQuery] = React.useState("");
  const all = groups.flatMap((g) => g.words);
  const isOpen = (w: VaultWord) => !!done?.includes(w.lesson);
  const unlocked = all.filter(isOpen).length;
  const q = query.trim().toLowerCase();
  // Search looks at names, and at meanings only for unlocked words (so locked ones don't give anything away).
  const matches = (w: VaultWord) => !q || w.term.toLowerCase().includes(q) || (isOpen(w) && `${w.short} ${w.example}`.toLowerCase().includes(q));
  const shown = groups.map((g) => ({ ...g, words: g.words.filter(matches) })).filter((g) => g.words.length);
  const count = shown.reduce((n, g) => n + g.words.length, 0);

  // Open the word named in the address (/vault#machine-learning).
  React.useEffect(() => {
    const openFromHash = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      const el = id ? document.getElementById(`word-${id}`) : null;
      if (el instanceof HTMLDetailsElement) {
        el.open = true;
        el.scrollIntoView({ block: "center" });
      }
    };
    openFromHash();
    window.addEventListener("hashchange", openFromHash);
    return () => window.removeEventListener("hashchange", openFromHash);
  }, []);

  return (
    <div className="grid gap-8">
      <div className="max-w-[calc(var(--measure)+3rem)] rounded-lg border bg-card p-4 shadow-card sm:p-5">
        <p className="font-display text-lg font-bold">{done ? `${unlocked} of ${all.length} words unlocked` : `${all.length} words`}</p>
        <Progress value={all.length ? (unlocked / all.length) * 100 : 0} label={`Words unlocked: ${unlocked} of ${all.length}`} className="mt-3" />
        <p className="mt-2 text-sm text-muted-foreground">Finish a lesson to unlock its words. Saved on this device only.</p>
      </div>

      <div className="max-w-[calc(var(--measure)+3rem)]">
        <label htmlFor="vault-search" className="font-semibold">
          Find a word
        </label>
        <div className="relative mt-1">
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
          <input
            id="vault-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoComplete="off"
            placeholder="For example: model"
            className="min-h-11 w-full rounded-md border-2 border-input bg-background py-2 pl-10 pr-3"
          />
        </div>
        <p aria-live="polite" className="mt-1 text-sm text-muted-foreground">
          {q ? (count === 1 ? "1 word found" : `${count} words found`) : ""}
        </p>
      </div>

      {shown.map((g) => (
        <section key={g.unit} aria-labelledby={`vault-unit-${g.unit}`}>
          <p className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Unit {g.unit}</p>
          <h2 id={`vault-unit-${g.unit}`} className="mt-1 text-xl font-bold">
            {g.title}
          </h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {g.words.map((w) => {
              const open = isOpen(w);
              return (
                <li key={w.id}>
                  <details id={`word-${w.id}`} className={cn("group rounded-lg border bg-card shadow-card", open ? "" : "border-dashed bg-muted/40")}>
                    <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg p-3 [&::-webkit-details-marker]:hidden">
                      {open ? <BookOpen aria-hidden="true" className="size-4 shrink-0 text-primary" /> : <Lock aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />}
                      <span className="font-semibold">{w.term}</span>
                      <span className="ml-auto shrink-0 text-sm text-muted-foreground">{open ? `Lesson ${w.label}` : `Unlocks in ${w.label}`}</span>
                      <span aria-hidden="true" className="text-muted-foreground transition-transform group-open:rotate-45">
                        +
                      </span>
                    </summary>
                    <div className="border-t px-3 pb-3 pt-2">
                      {open ? (
                        <>
                          <p>{w.short}</p>
                          {w.example && (
                            <p className="mt-2 text-sm text-muted-foreground">
                              <span className="font-semibold text-foreground">Example: </span>
                              {w.example}
                            </p>
                          )}
                          <Link
                            href={`/lessons/${w.lessonSlug}`}
                            className="mt-2 inline-flex min-h-11 items-center gap-1 rounded-sm font-semibold text-primary underline underline-offset-4 hover:no-underline"
                          >
                            Review lesson {w.label}: {w.lessonTitle} <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
                          </Link>
                        </>
                      ) : (
                        <>
                          <p>Finish lesson {w.label} to unlock this word.</p>
                          <Link
                            href={`/lessons/${w.lessonSlug}`}
                            className="mt-1 inline-flex min-h-11 items-center gap-1 rounded-sm font-semibold text-primary underline underline-offset-4 hover:no-underline"
                          >
                            Go to lesson {w.label}: {w.lessonTitle} <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
                          </Link>
                        </>
                      )}
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {q && count === 0 && <p className="text-muted-foreground">No words match &ldquo;{query.trim()}&rdquo;.</p>}
    </div>
  );
}
