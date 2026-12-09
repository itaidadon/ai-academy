"use client";

// Unit summary page (audit Dec 8): before every lesson in the unit is done, it says what's in the unit,
// not "You've reached the end". The page is built ahead of time, so the first paint (no progress yet) also
// uses the "todo" wording; it switches once this device's progress is read. Rules: lib/progress.ts.
import { useDoneLessons } from "@/lib/progress-client";
import { learnedHeadingText, unitIntroText, unitStage } from "@/lib/progress";

export function UnitIntro({ position, lessons }: { position: number; lessons: number[] }) {
  return <p>{unitIntroText(position, unitStage(lessons, useDoneLessons()))}</p>;
}

export function LearnedHeading({ lessons }: { lessons: number[] }) {
  return <>{learnedHeadingText(unitStage(lessons, useDoneLessons()))}</>;
}
