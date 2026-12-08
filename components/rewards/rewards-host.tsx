"use client";

import * as React from "react";
import { EARNED_EVENT, LESSON_END_EVENT, LESSON_END_SHOWN, LESSON_END_START, useRewardsEngine } from "@/lib/rewards-client";
import { toastText, type Badge, type UnitLessons } from "@/lib/rewards";
import { unlockSummary, unlockToast, unlocksIn, type Unlock } from "@/lib/milestones";
import { AvatarWithExtras, oneExtra } from "@/components/me/avatar-extras";
import { useProfile } from "@/components/me/profile-client";

const SHOW_MS = 4000;

/**
 * Mounted once in the layout: runs the rewards engine and shows a calm toast ("Lesson done · +10",
 * "Badge: Sharp filter"). 4 seconds, no sound or confetti, doesn't take focus; several merge.
 * XP milestones (Brief #28) add their own line after the XP line ("Unlocked: Sky ring · Data sorter"),
 * never merged into it.
 */
export function RewardsHost({ units, badges }: { units: UnitLessons[]; badges: Badge[] }) {
  useRewardsEngine(units);
  const avatar = useProfile()?.avatar;
  const [text, setText] = React.useState("");
  const [unlocks, setUnlocks] = React.useState<Unlock[]>([]);
  const [summary, setSummary] = React.useState("");
  const timer = React.useRef<number | null>(null);

  React.useEffect(() => {
    // A lesson's quiz just finished: its rewards show in the lesson-end sheet, not as a toast.
    // (The quiz sends "start", the rewards are saved, then "end", all in one go.)
    // If the sheet doesn't appear (it says so with LESSON_END_SHOWN), the toast shows what was earned instead.
    let quiet = false;
    let held: string[] = [];
    let shown = false;
    let fallback: number | null = null;
    const onLessonEnd = () => {
      quiet = true;
      held = [];
      shown = false;
    };
    const onShown = () => {
      shown = true;
    };
    const onLessonEndDone = () => {
      quiet = false;
      if (fallback) window.clearTimeout(fallback);
      const ids = held;
      fallback = window.setTimeout(() => {
        if (!shown && ids.length) show(ids, false);
      }, 300);
    };
    const show = (newly: string[], welcome: boolean, onLoad = false) => {
      const line = toastText(newly, badges, welcome);
      // Several unlocks from one page load: one calm line (QA L3). A single unlock keeps its own line.
      const merged = onLoad ? unlockSummary(newly) : null;
      const got = merged ? [] : unlocksIn(newly);
      if (!line && !got.length && !merged) return;
      if (merged) setSummary(merged);
      if (line) setText((prev) => (prev ? [...new Set([...prev.split(" · "), ...line.split(" · ")])].join(" · ") : line));
      if (got.length)
        setUnlocks((prev) => {
          // One line per milestone: an extra and its title that arrive close together share a line.
          const out = [...prev];
          for (const u of got) {
            const i = out.findIndex((x) => x.m.key === u.m.key);
            if (i >= 0) out[i] = { m: u.m, extra: out[i].extra || u.extra, title: out[i].title || u.title };
            else out.push(u);
          }
          return out;
        });
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        setText("");
        setUnlocks([]);
        setSummary("");
      }, SHOW_MS);
    };
    const onEarned = (ev: Event) => {
      const d = (ev as CustomEvent<{ newly: string[]; welcome?: boolean; onLoad?: boolean }>).detail;
      if (quiet) {
        held = [...held, ...d.newly];
        return;
      }
      show(d.newly, !!d.welcome, !!d.onLoad);
    };
    window.addEventListener(EARNED_EVENT, onEarned);
    window.addEventListener(LESSON_END_START, onLessonEnd);
    window.addEventListener(LESSON_END_EVENT, onLessonEndDone);
    window.addEventListener(LESSON_END_SHOWN, onShown);
    return () => {
      window.removeEventListener(LESSON_END_SHOWN, onShown);
      if (fallback) window.clearTimeout(fallback);
      window.removeEventListener(EARNED_EVENT, onEarned);
      window.removeEventListener(LESSON_END_START, onLessonEnd);
      window.removeEventListener(LESSON_END_EVENT, onLessonEndDone);
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [badges]);

  return (
    // Above the phone tab bar and the safe area; never covers the main button for long (4 seconds).
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 flex justify-center px-4 sm:bottom-4">
      <div role="status" aria-live="polite" className={text || unlocks.length || summary ? "toast-in flex max-w-[343px] flex-col items-center gap-1.5 rounded-md border border-border bg-surface-raised px-4 py-3 text-center text-sm font-semibold text-foreground shadow-raised sm:max-w-md" : "sr-only"}>
        {text && <p>{text}</p>}
        {summary && <p data-unlock-summary>{summary}</p>}
        {unlocks.map((u) => (
          <p key={u.m.key} data-unlock={u.m.key} className="flex items-center gap-2.5">
            {u.extra && <AvatarWithExtras avatar={avatar} worn={oneExtra(u.m.key)} size={24} />}
            <span>{unlockToast(u)}</span>
          </p>
        ))}
      </div>
    </div>
  );
}
