// Brief #36: is this the iPhone app? Everything phone-only checks here first.
// - APP_BUILD: true only in `npm run build:app` (next.config.ts sets NEXT_PUBLIC_GLIMZU_APP). The web build never
//   runs phone code, so the website behaves exactly as before.
// - isNativeApp(): the app build AND running inside the Capacitor app (Capacitor.isNativePlatform()).
import { Capacitor } from "@capacitor/core";

export const APP_BUILD = process.env.NEXT_PUBLIC_GLIMZU_APP === "1";

export function isNativeApp(): boolean {
  if (!APP_BUILD) return false;
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

/** Saved for this launch only: the page a "cold" load asked for, opened by the router once Home is up. */
export const COLD_ROUTE_KEY = "glimzu-app:cold-route";

/**
 * Runs first in <head>, app build only. The iPhone app's file server sends the home page's file for any address
 * without a file extension (Capacitor's router: "/lessons/x" gets /index.html). Moving between pages with the
 * router is fine (it loads its own .txt files), but a full load of a deep address (a reload, a plain <a> link,
 * iOS restarting the web view) would show Home's content under the wrong address. So: go to "/" and let the
 * router open the page from there (components/native/native-host.tsx). Same check Capacitor uses for "native".
 */
export function coldLoadScript(): string {
  return `try{var w=window,n=(w.webkit&&w.webkit.messageHandlers&&w.webkit.messageHandlers.bridge)||w.androidBridge||(w.CapacitorCustomPlatform&&w.CapacitorCustomPlatform.name!=="web"),p=location.pathname;if(n&&p!=="/"&&p!=="/index.html"){sessionStorage.setItem(${JSON.stringify(COLD_ROUTE_KEY)},p+location.search+location.hash);location.replace("/")}}catch(e){}`;
}

/** A route the router may open after a cold load: an in-app path only (no "//host", no scheme). */
export function safeColdRoute(v: string | null | undefined): string | null {
  if (!v || !v.startsWith("/") || v.startsWith("//") || v === "/" || v === "/index.html") return null;
  return v;
}

/** Links that leave the app open in Safari: http(s) to another host. */
export function isExternalHref(href: string | null | undefined, appOrigin: string): boolean {
  if (!href) return false;
  try {
    const u = new URL(href, appOrigin);
    return (u.protocol === "http:" || u.protocol === "https:") && u.origin !== appOrigin;
  } catch {
    return false;
  }
}
