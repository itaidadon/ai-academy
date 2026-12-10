"use client";

// Brief #36: "Remind me tomorrow" — the iPhone app's stand-in for the calendar button. One reminder the next day
// (quiet hours move it to 17:00); that day's day-2 reminder is then skipped. Rules: lib/reminders.ts.
import * as React from "react";
import { BellPlus } from "lucide-react";
import { APP_COPY } from "@/lib/app-strings";
import { LINES, remindTomorrow, useReminderState, type Line } from "@/lib/reminders-client";

export function RemindTomorrow() {
  const state = useReminderState();
  const [line, setLine] = React.useState<Line>(null);
  const [busy, setBusy] = React.useState(false);
  const [now] = React.useState(() => Date.now());
  const set = !!state?.tomorrowAt && state.tomorrowAt > now;
  const shown: Line = line ?? (set ? "tomorrowDone" : null);
  const c = APP_COPY.tomorrow;
  return (
    <div className="flex flex-col items-start gap-1" data-remind-tomorrow>
      {!set && (
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setLine(await remindTomorrow());
            setBusy(false);
          }}
          className="inline-flex min-h-11 items-center gap-2 rounded-md border-[1.5px] border-line-strong px-4 font-bold hover:bg-muted"
        >
          <BellPlus aria-hidden="true" className="size-4 shrink-0" /> {c.button}
        </button>
      )}
      {shown ? (
        <p role="status" data-remind-line={shown} className="text-sm font-semibold">
          {LINES[shown]}
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">{c.helper}</p>
      )}
    </div>
  );
}
