// Brief #36: the iPhone app build switch, and the small helpers the app build needs that load no phone code.
// Nothing here imports @capacitor/* (that lives in lib/native.ts, which only app-only code imports), so server
// pages can use APP_BUILD and <AppText> without pulling phone code into the website.
// - APP_BUILD: true only in `npm run build:app` (next.config.ts sets NEXT_PUBLIC_GLIMZU_APP). On the web build it
//   is false, and every APP_BUILD branch renders exactly what the website rendered before.

export const APP_BUILD = process.env.NEXT_PUBLIC_GLIMZU_APP === "1";

/** Saved for this launch only: the page a "cold" load asked for, opened by the router once Home is up. */
export const COLD_ROUTE_KEY = "glimzu-app:cold-route";

/**
 * Set on <html> in the app build when the page runs inside the iPhone app (the same signal Capacitor uses for
 * isNativePlatform(): its "bridge" message handler). App-only words are shown with CSS keyed on it (APP_TEXT_CSS),
 * so the right words are there from the first paint and never flash.
 */
export const NATIVE_ATTR = "data-native";

/**
 * Runs first in <head>, app build only (app/layout.tsx puts it in front of the theme script, in the same tag, so the
 * website's <head> keeps exactly the same tags).
 * 1. Inside the app: marks <html data-native> (see NATIVE_ATTR).
 * 2. Adds the APP_TEXT_CSS <style> (app words vs website words).
 * 3. The iPhone app's file server sends the home page's file for any address without a file extension
 *    (Capacitor's router: "/lessons/x" gets /index.html). Moving between pages with the router is fine (it loads
 *    its own .txt files), but a full load of a deep address (a reload, a plain <a> link, iOS restarting the web
 *    view) would show Home's content under the wrong address. So: go to "/" and let the router open the page from
 *    there (components/native/native-host.tsx).
 */
export function coldLoadScript(): string {
  return `try{var w=window,n=(w.webkit&&w.webkit.messageHandlers&&w.webkit.messageHandlers.bridge)||w.androidBridge||(w.CapacitorCustomPlatform&&w.CapacitorCustomPlatform.name!=="web"),p=location.pathname;try{var d=document;if(n)d.documentElement.setAttribute(${JSON.stringify(NATIVE_ATTR)},"");var s=d.createElement("style");s.textContent=${JSON.stringify(APP_TEXT_CSS)};d.head.appendChild(s)}catch(e){}if(n&&p!=="/"&&p!=="/index.html"){sessionStorage.setItem(${JSON.stringify(COLD_ROUTE_KEY)},p+location.search+location.hash);location.replace("/")}}catch(e){}`;
}

/**
 * App build only (added to <head> by coldLoadScript): inside the app, app words show and website words hide; in a normal browser
 * it's the other way round. Used by <AppText> (components/native/app-text.tsx) and appHtml() (lib/app-strings.ts).
 */
export const APP_TEXT_CSS = `html:not([${NATIVE_ATTR}]) [data-app-text="app"]{display:none!important}html[${NATIVE_ATTR}] [data-app-text="web"]{display:none!important}`;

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
