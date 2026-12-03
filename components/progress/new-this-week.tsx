"use client";

import * as React from "react";
import { Sparkles } from "lucide-react";
import { isNewThisWeek, pacificDate } from "@/lib/release";

const noSubscribe = () => () => {};
/** Today in Pacific time, in the browser (null while the page is being built). */
function usePacificToday(): string | null {
  return React.useSyncExternalStore(noSubscribe, () => pacificDate(), () => null);
}

/** unit: the number learners see (its position). */
type NewUnit = { unit: number; title: string; releaseOn: string | null; href: string };

/** Home page: "New this week" for 7 days after a unit's release date. */
export function NewThisWeekBanner({ units }: { units: NewUnit[] }) {
  const today = usePacificToday();
  const fresh = today ? units.filter((u) => isNewThisWeek(u.releaseOn, today)) : [];
  if (!fresh.length) return null;
  return (
    <section aria-label="New this week" className="rounded-lg border-2 border-gold bg-progress-soft p-4 sm:p-5">
      <p className="flex items-center gap-2 font-display text-lg font-bold">
        <Sparkles aria-hidden="true" className="size-5 text-gold" /> New this week
      </p>
      <ul className="mt-1 grid gap-1">
        {fresh.map((u) => (
          <li key={u.unit}>
            <a href={u.href} className="inline-flex min-h-11 items-center font-bold text-foreground underline underline-offset-4 hover:no-underline">
              Unit {u.unit}: {u.title}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** "New" tag next to a unit's name on the home page, for 7 days after its release date. */
export function NewTag({ releaseOn }: { releaseOn: string | null }) {
  const today = usePacificToday();
  if (!today || !isNewThisWeek(releaseOn, today)) return null;
  return <span className="rounded-pill bg-progress px-2.5 py-0.5 text-[13px] font-bold text-progress-foreground">New</span>;
}
