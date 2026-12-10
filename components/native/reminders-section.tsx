"use client";

// Brief #36: the "Lesson reminders" switch on the Me page (the app's settings). iPhone app only.
// Off cancels every reminder. On asks Apple's permission if it still can; if iPhone has notifications off for the
// app, it says where to turn them on (the app can't). Testers' builds: 7 taps on the heading switch a test mode
// (1 and 2 minutes instead of 1 and 4 days), so QA doesn't wait 5 days.
import * as React from "react";
import { APP_COPY } from "@/lib/app-strings";
import { isNativeApp } from "@/lib/native";
import { LINES, checkPerm, setRemindersOn, setTestMode, usePerm, useReminderState, type Line } from "@/lib/reminders-client";
import { useClientOnce } from "@/lib/use-client-once";
import { cn } from "@/lib/utils";

const TEST_TAPS = 7;

export function RemindersSection({ card, h2 }: { card: string; h2: string }) {
  const native = useClientOnce(isNativeApp);
  if (!native) return null;
  return <Reminders card={card} h2={h2} />;
}

function Reminders({ card, h2 }: { card: string; h2: string }) {
  const state = useReminderState();
  const perm = usePerm();
  const [line, setLine] = React.useState<Line>(null);
  const [busy, setBusy] = React.useState(false);
  const taps = React.useRef(0);
  React.useEffect(() => {
    void checkPerm();
  }, []);
  const on = !!state?.on && perm === "granted";
  const c = APP_COPY.settings;
  return (
    <section aria-labelledby="me-reminders" className={card} data-me-reminders>
      <h2
        id="me-reminders"
        className={h2}
        onClick={() => {
          if (++taps.current >= TEST_TAPS) {
            taps.current = 0;
            void setTestMode(!state?.test);
          }
        }}
      >
        {c.heading}
      </h2>
      <div className="flex min-h-12 items-center justify-between gap-3">
        <span className="flex flex-col">
          <span id="me-reminders-label" className="font-bold">{c.label}</span>
          <span id="me-reminders-hint" className="text-sm text-muted-foreground" data-reminders-hint={perm === "denied" ? "blocked" : "normal"}>
            {perm === "denied" ? c.helperBlocked : c.helper}
          </span>
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-labelledby="me-reminders-label"
          aria-describedby="me-reminders-hint"
          disabled={state === null || perm === null || busy}
          onClick={async () => {
            setBusy(true);
            setLine(await setRemindersOn(!on));
            setBusy(false);
          }}
          className="relative inline-flex min-h-11 min-w-14 shrink-0 items-center justify-center rounded-pill"
        >
          <span className={cn("relative block h-8 w-[52px] rounded-pill border-[1.5px]", on ? "border-primary bg-primary" : "border-line-strong bg-surface-sunken")}>
            <span className={cn("absolute top-[2.5px] block size-6 rounded-full transition-[left]", on ? "left-[23px] bg-primary-foreground" : "left-[3px] bg-muted-foreground")} />
          </span>
        </button>
      </div>
      {line && (
        <p role="status" data-reminders-line={line} className="text-sm font-semibold">
          {LINES[line]}
        </p>
      )}
      {state?.test && (
        <p data-reminders-test className="text-sm font-semibold text-retry">
          {c.testMode}
        </p>
      )}
    </section>
  );
}
