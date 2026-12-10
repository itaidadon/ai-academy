"use client";

// Home page reminder in the iPhone app build (Brief #36). Inside the app: "Remind me tomorrow" (a reminder set on the
// phone), since a .ics download does nothing useful there. The same build in a normal browser: the website's
// calendar button. The website build never loads this file (app/page.tsx renders CalendarReminder directly).
import { CalendarReminder } from "@/components/day2/calendar-reminder";
import { RemindTomorrow } from "@/components/native/remind-tomorrow";
import { isNativeApp } from "@/lib/native";
import { useClientOnce } from "@/lib/use-client-once";

export function DayTwoReminder() {
  const native = useClientOnce(isNativeApp);
  if (native === null) return null;
  return native ? <RemindTomorrow /> : <CalendarReminder />;
}
