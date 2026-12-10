"use client";

// Brief #35: the "Open <name> in one tap" tip. Shown once on this device, on an iPhone or Android phone, after lesson 1.1
// is done, once no lesson-end sheet or intro is showing (so it comes "after lesson 1's sheet"). Never on a
// desktop or inside an installed web app. "Got it" / "Not now" hide it; it is never shown again either way.
// Rules and wording: lib/day2.ts.
import * as React from "react";
import { Smartphone } from "lucide-react";
import { PRODUCT_NAME } from "@/lib/brand";
import { HOME_TIP_KEY, shouldShowTip, tipCopy, tipPlatform, type TipPlatform, type TipSaved } from "@/lib/day2";
import { useDoneLessons } from "@/lib/progress-client";
import { isNativeApp } from "@/lib/native";
import { useClientOnce } from "@/lib/use-client-once";

const read = () => {
  try {
    return localStorage.getItem(HOME_TIP_KEY);
  } catch {
    return "shown"; // no storage: don't show something we can't remember closing
  }
};
const save = (v: TipSaved) => {
  try {
    localStorage.setItem(HOME_TIP_KEY, v);
  } catch {
    // Storage blocked: the tip just closes.
  }
};
/** "**bold**" in the steps -> <strong>. */
const rich = (s: string) => s.split("**").map((p, i) => (i % 2 ? <strong key={i}>{p}</strong> : p));

// The tip's state on this page: "showing", or what's saved ("none" = never shown).
let showing = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribeTip = (l: () => void) => {
  listeners.add(l);
  window.addEventListener("storage", l);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", l);
  };
};
const tipSnapshot = () => (showing ? "showing" : (read() ?? "none"));

// Wait while a dialog (the lesson-end sheet) is open or the intro / age question shows.
const subscribeBlocked = (l: () => void) => {
  const mo = new MutationObserver(l);
  mo.observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["open", "data-age"] });
  return () => mo.disconnect();
};
const blockedSnapshot = () => !!document.querySelector("dialog[open]") || document.documentElement.dataset.age === "ask";

function detect(): TipPlatform | null {
  // Inside the iPhone app (Brief #36) there's no home screen to add: the app is already there.
  if (isNativeApp()) return null;
  const nav = navigator as Navigator & { standalone?: boolean };
  const standalone = window.matchMedia?.("(display-mode: standalone)").matches || nav.standalone === true;
  return tipPlatform(nav.userAgent, nav.maxTouchPoints ?? 0, standalone);
}

export function HomeScreenTip({ firstLesson }: { firstLesson: number }) {
  const done = useDoneLessons();
  const platform = useClientOnce(detect);
  const blocked = React.useSyncExternalStore(subscribeBlocked, blockedSnapshot, () => true);
  const state = React.useSyncExternalStore(subscribeTip, tipSnapshot, () => "shown");
  const due = state !== "showing" && !blocked && !!done && shouldShowTip(platform, done.includes(firstLesson), state === "none" ? null : state);

  React.useEffect(() => {
    if (!due) return;
    save("shown"); // shown once: even if it's ignored, it doesn't come back
    showing = true;
    emit();
  }, [due]);

  if (state !== "showing" || !platform) return null;
  const c = tipCopy(platform, PRODUCT_NAME);
  const close = (v: TipSaved) => {
    save(v);
    showing = false;
    emit();
  };
  return (
    <div className="fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 flex justify-center px-3 sm:bottom-4">
      <section
        aria-labelledby="home-tip-title"
        data-home-tip={platform}
        className="toast-in max-h-[calc(100dvh-9rem)] w-full max-w-[400px] overflow-y-auto rounded-lg border bg-surface-raised p-4 text-foreground shadow-raised"
      >
        <h2 id="home-tip-title" className="flex items-center gap-2 text-lg font-bold">
          <Smartphone aria-hidden="true" className="size-5 shrink-0 text-primary" /> {c.title}
        </h2>
        <p className="mt-1">{c.body}</p>
        <p className="mt-3 text-sm font-bold">{c.heading}</p>
        <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm">
          {c.steps.map((s) => (
            <li key={s}>{rich(s)}</li>
          ))}
        </ol>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => close("got-it")} className="min-h-11 rounded-md bg-primary px-4 font-bold text-primary-foreground hover:bg-primary/90">
            Got it
          </button>
          <button type="button" onClick={() => close("not-now")} className="min-h-11 rounded-md border-[1.5px] border-line-strong px-4 font-bold hover:bg-muted">
            Not now
          </button>
        </div>
      </section>
    </div>
  );
}
