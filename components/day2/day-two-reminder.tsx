"use client";

// Home page reminder (Brief #35 / #36). On the website: the calendar button, exactly as before. In the iPhone app:
// "Remind me tomorrow" instead (a reminder set on the phone), since a .ics download does nothing useful there.
import { CalendarReminder } from "@/components/day2/calendar-reminder";
import { RemindTomorrow } from "@/components/native/remind-tomorrow";
import { APP_BUILD, isNativeApp } from "@/lib/native";
import { useClientOnce } from "@/lib/use-client-once";

function AppBuildReminder() {
  const native = useClientOnce(isNativeApp);
  if (native === null) return null;
  return native ? <RemindTomorrow /> : <CalendarReminder />;
}

export function DayTwoReminder() {
  // The web build never has APP_BUILD, so it renders the calendar button on the server as it always did.
  return APP_BUILD ? <AppBuildReminder /> : <CalendarReminder />;
}
