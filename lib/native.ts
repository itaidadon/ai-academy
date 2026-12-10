// Brief #36: is this the iPhone app? Everything phone-only checks here first.
// Only app-only code imports this file (components/native/*, lib/reminders-client.ts), and the web build never
// loads that code (next.config.ts), so @capacitor/core never reaches the website.
// - isNativeApp(): the app build AND running inside the Capacitor app (Capacitor.isNativePlatform()).
import { Capacitor } from "@capacitor/core";
import { APP_BUILD } from "./app-build.ts";

export { APP_BUILD, COLD_ROUTE_KEY, coldLoadScript, isExternalHref, safeColdRoute } from "./app-build.ts";

export function isNativeApp(): boolean {
  if (!APP_BUILD) return false;
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}
