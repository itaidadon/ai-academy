// Brief #36 fix round (M3): words that differ in the iPhone app. Plain functions (no hooks, no "use client"), so
// server pages and client components can both call them.
// - Website build (APP_BUILD false): each returns the website's own text or element, unchanged. The page's HTML and
//   its React data come out exactly as they did before (no extra wrapper, no extra empty slot).
// - App build: both versions are rendered, each marked data-app-text="app" / "web". The <head> CSS (APP_TEXT_CSS in
//   lib/app-build.ts) shows the app version only inside the app (the same check as isNativeApp()) and the website
//   version otherwise. Both are in the first paint, so nothing flashes.
import * as React from "react";
import { APP_BUILD } from "@/lib/app-build";

type Marked = React.ReactElement<{ "data-app-text"?: "app" | "web" }>;
const mark = (el: Marked, as: "app" | "web") => React.cloneElement(el, { "data-app-text": as });

/** Inline words: `<p>{appText("saved in this browser", "saved on this phone")}</p>`. */
export function appText(web: string, app: string): React.ReactNode {
  if (!APP_BUILD) return web;
  return (
    <>
      <span data-app-text="app">{app}</span>
      <span data-app-text="web">{web}</span>
    </>
  );
}

/** A whole element with an app version (e.g. a paragraph). */
export function appSwap(web: Marked, app: Marked): React.ReactNode {
  if (!APP_BUILD) return web;
  return (
    <>
      {mark(app, "app")}
      {mark(web, "web")}
    </>
  );
}

/** An element the app adds right after one the website has (e.g. a new list item or paragraph). */
export function appAfter(web: React.ReactNode, app: Marked): React.ReactNode {
  if (!APP_BUILD) return web;
  return (
    <>
      {web}
      {mark(app, "app")}
    </>
  );
}
