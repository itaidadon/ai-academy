"use client";

// Brief #36: "Want a nudge?" — iPhone app only. Shown once, after lesson 1.1's end sheet has closed (same moment the
// website shows its home-screen tip, which the app never shows). Apple's own prompt only comes after "Yes, remind me",
// because iPhone shows it once ever. Rules: lib/reminders.ts. Words: lib/app-strings.ts.
import * as React from "react";
import { BellRing } from "lucide-react";
import { APP_COPY } from "@/lib/app-strings";
import { useAgeStatus } from "@/lib/age-client";
import { isNativeApp } from "@/lib/native";
import { useDoneLessons } from "@/lib/progress-client";
import { LINES, nudgeNo, nudgeYes, useReminderState, type Line } from "@/lib/reminders-client";
import { shouldShowNudge } from "@/lib/reminders";
import { useClientOnce } from "@/lib/use-client-once";

// Wait while a dialog (the lesson-end sheet) is open or the intro / age question shows (as the home-screen tip does).
const subscribeBlocked = (l: () => void) => {
  const mo = new MutationObserver(l);
  mo.observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["open", "data-age"] });
  return () => mo.disconnect();
};
const blockedSnapshot = () => !!document.querySelector("dialog[open]") || document.documentElement.dataset.age === "ask";

export function NudgeCard({ firstLesson }: { firstLesson: number }) {
  const native = useClientOnce(isNativeApp);
  const done = useDoneLessons();
  const state = useReminderState();
  const age = useAgeStatus();
  const blocked = React.useSyncExternalStore(subscribeBlocked, blockedSnapshot, () => true);
  const [line, setLine] = React.useState<Line>(null);
  const [busy, setBusy] = React.useState(false);
  const lineRef = React.useRef<HTMLParagraphElement>(null);

  const due =
    !!native &&
    !!done &&
    !!state &&
    shouldShowNudge({ native: true, firstLessonDone: done.includes(firstLesson), blocked, ageOk: age !== "unknown" && age !== "ask", state });

  React.useEffect(() => {
    if (line) lineRef.current?.focus();
  }, [line]);

  // Once answered, the card stays only to show its "no" line, until "Got it".
  if (!due && !line) return null;
  const close = () => setLine(null);
  const c = APP_COPY.nudge;
  return (
    <div className="fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 flex justify-center px-3 sm:bottom-4">
      <section aria-labelledby="nudge-title" data-nudge-card className="toast-in w-full max-w-[400px] rounded-lg border bg-surface-raised p-4 text-foreground shadow-raised">
        <h2 id="nudge-title" className="flex items-center gap-2 text-lg font-bold">
          <BellRing aria-hidden="true" className="size-5 shrink-0 text-primary" /> {c.title}
        </h2>
        {line ? (
          <>
            <p ref={lineRef} tabIndex={-1} role="status" data-nudge-line={line} className="mt-1">
              {LINES[line]}
            </p>
            <button type="button" onClick={close} className="mt-4 min-h-11 w-full rounded-md bg-primary px-4 font-bold text-primary-foreground hover:bg-primary/90">
              {c.close}
            </button>
          </>
        ) : (
          <>
            <p className="mt-1">{c.body}</p>
            {/* px-2 on both buttons keeps "Yes, remind me" on one line on a 390 px phone (QA #36 L9). */}
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={busy}
                data-nudge-yes
                onClick={async () => {
                  setBusy(true);
                  const l = await nudgeYes();
                  setBusy(false);
                  if (l) setLine(l);
                  else close();
                }}
                className="min-h-11 rounded-md bg-primary px-2 font-bold text-primary-foreground hover:bg-primary/90"
              >
                {c.yes}
              </button>
              <button
                type="button"
                disabled={busy}
                data-nudge-no
                onClick={() => setLine(nudgeNo())}
                className="min-h-11 rounded-md border-[1.5px] border-line-strong px-2 font-bold hover:bg-muted"
              >
                {c.no}
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
