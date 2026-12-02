"use client";

import * as React from "react";
import { EARNED_EVENT, useRewardsEngine } from "@/lib/rewards-client";
import { toastText, type Badge, type UnitLessons } from "@/lib/rewards";

const SHOW_MS = 4000;

/**
 * Mounted once in the layout: runs the rewards engine and shows a calm toast ("Lesson done · +10",
 * "Badge: Sharp filter"). 4 seconds, no sound or confetti, doesn't take focus; several merge.
 */
export function RewardsHost({ units, badges }: { units: UnitLessons[]; badges: Badge[] }) {
  useRewardsEngine(units);
  const [text, setText] = React.useState("");
  const timer = React.useRef<number | null>(null);

  React.useEffect(() => {
    const onEarned = (ev: Event) => {
      const d = (ev as CustomEvent<{ newly: string[]; welcome?: boolean }>).detail;
      const line = toastText(d.newly, badges, !!d.welcome);
      if (!line) return;
      setText((prev) => (prev ? [...new Set([...prev.split(" · "), ...line.split(" · ")])].join(" · ") : line));
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setText(""), SHOW_MS);
    };
    window.addEventListener(EARNED_EVENT, onEarned);
    return () => {
      window.removeEventListener(EARNED_EVENT, onEarned);
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [badges]);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-4">
      <p role="status" aria-live="polite" className={text ? "max-w-md rounded-pill bg-foreground px-5 py-2.5 text-center text-sm font-semibold text-background shadow-card" : "sr-only"}>
        {text}
      </p>
    </div>
  );
}
