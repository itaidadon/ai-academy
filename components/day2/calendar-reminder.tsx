"use client";

// Brief #35: "Add a reminder to my calendar". The .ics file is built here, in the browser, and saved as a
// download: no server request, so "Nothing is sent to us" is true. One event, tomorrow at this time, 10 minutes,
// no repeat (lib/day2.ts).
import { CalendarPlus } from "lucide-react";
import { PRODUCT_NAME, SITE_URL } from "@/lib/brand";
import { CALENDAR_MINUTES, buildIcs, calendarText } from "@/lib/day2";

function uid() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function CalendarReminder() {
  const add = () => {
    const ics = buildIcs(new Date(), PRODUCT_NAME, SITE_URL, uid());
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = calendarText(PRODUCT_NAME, SITE_URL).fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={add}
        className="inline-flex min-h-11 items-center gap-2 rounded-md border-[1.5px] border-line-strong px-4 font-bold hover:bg-muted"
      >
        <CalendarPlus aria-hidden="true" className="size-4 shrink-0" /> Add a reminder to my calendar
      </button>
      <p className="text-sm text-muted-foreground">
        Adds a {CALENDAR_MINUTES}-minute {PRODUCT_NAME} time to your calendar. Nothing is sent to us.
      </p>
    </div>
  );
}
