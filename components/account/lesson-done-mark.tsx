"use client";
import { CheckCircle2 } from "lucide-react";
import { useLessonDone } from "@/lib/progress-client";

/** Small "Done" mark on the home page for lessons finished in this browser (or synced from the account). */
export function LessonDoneMark({ slug }: { slug: string }) {
  const done = useLessonDone(slug);
  if (!done) return null;
  return (
    <span className="ml-auto flex items-center gap-1 font-semibold text-success">
      <CheckCircle2 aria-hidden="true" className="size-4" /> Done
    </span>
  );
}
