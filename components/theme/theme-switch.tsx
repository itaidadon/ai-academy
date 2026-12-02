"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { CLEARED_EVENT } from "@/lib/age-client";
import { THEME_KEY, isTheme, type Theme } from "@/lib/theme";
import { cn } from "@/lib/utils";

const PICK_EVENT = "ai-academy:theme";
const DARK_QUERY = "(prefers-color-scheme: dark)";

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
function readPick(): Theme | null {
  try {
    const v = storage()?.getItem(THEME_KEY);
    return isTheme(v) ? v : null;
  } catch {
    return null;
  }
}
/** Keep <html data-theme> in step with what's saved (none saved = follow the device). */
function apply(pick: Theme | null) {
  if (pick) document.documentElement.dataset.theme = pick;
  else delete document.documentElement.dataset.theme;
}
function subscribe(cb: () => void) {
  const mq = window.matchMedia(DARK_QUERY);
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === THEME_KEY) {
      apply(readPick());
      cb();
    }
  };
  // "Clear my progress" and under-13 remove every saved key, the theme pick included.
  const onCleared = () => {
    apply(null);
    cb();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CLEARED_EVENT, onCleared);
  window.addEventListener(PICK_EVENT, cb);
  mq.addEventListener("change", cb);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CLEARED_EVENT, onCleared);
    window.removeEventListener(PICK_EVENT, cb);
    mq.removeEventListener("change", cb);
  };
}
/** "dark" / "light" (picked) or "device-dark" / "device-light" (no pick yet). null while the page is built. */
function snapshot(): string {
  return readPick() ?? (window.matchMedia(DARK_QUERY).matches ? "device-dark" : "device-light");
}

/** Footer: Dark / Light. Follows the device until the learner picks; the pick stays on this device. */
export function ThemeSwitch() {
  const state = React.useSyncExternalStore(subscribe, snapshot, () => null);
  const shown: Theme | null = state === null ? null : state.endsWith("dark") ? "dark" : "light";
  const pick = (t: Theme) => {
    try {
      storage()?.setItem(THEME_KEY, t);
    } catch {
      /* storage blocked: still switch for this visit */
    }
    apply(t);
    window.dispatchEvent(new Event(PICK_EVENT));
  };
  return (
    <div className="mx-auto flex max-w-md flex-col gap-2 text-left">
      <div className="flex items-center justify-between gap-4">
        <p id="theme-label" className="font-bold text-foreground">
          Theme
        </p>
        <div role="group" aria-labelledby="theme-label" className="flex gap-1 rounded-pill border-[1.5px] border-line-strong p-1">
          {(["dark", "light"] as const).map((t) => {
            const on = shown === t;
            const Icon = t === "dark" ? Moon : Sun;
            return (
              <button
                key={t}
                type="button"
                aria-pressed={on}
                onClick={() => pick(t)}
                className={cn(
                  "inline-flex min-h-11 min-w-20 items-center justify-center gap-1.5 rounded-pill px-4 font-bold",
                  on ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-surface-raised"
                )}
              >
                <Icon aria-hidden="true" className="size-4" />
                {t === "dark" ? "Dark" : "Light"}
              </button>
            );
          })}
        </div>
      </div>
      <p className="text-sm text-muted-foreground">Starts on your device setting. Your pick stays on this device.</p>
    </div>
  );
}
