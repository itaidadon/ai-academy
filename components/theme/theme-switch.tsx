"use client";

import * as React from "react";
import { Monitor, Moon, Sun } from "lucide-react";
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

type Choice = "device" | Theme;

/**
 * Me page: Theme as a radio group (Device / Dark / Light). Device removes the saved pick and follows
 * the phone or computer; Dark and Light are saved on this device. Arrow keys move between choices.
 */
export function ThemePicker() {
  const state = React.useSyncExternalStore(subscribe, snapshot, () => null);
  const current: Choice | null = state === null ? null : state === "dark" || state === "light" ? state : "device";
  const choose = (c: Choice) => {
    try {
      if (c === "device") storage()?.removeItem(THEME_KEY);
      else storage()?.setItem(THEME_KEY, c);
    } catch {
      /* storage blocked: still switch for this visit */
    }
    apply(c === "device" ? null : c);
    window.dispatchEvent(new Event(PICK_EVENT));
  };
  const opts: { c: Choice; label: string; Icon: typeof Moon }[] = [
    { c: "device", label: "Device", Icon: Monitor },
    { c: "dark", label: "Dark", Icon: Moon },
    { c: "light", label: "Light", Icon: Sun },
  ];
  const refs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const move = (i: number) => {
    const j = (i + opts.length) % opts.length;
    choose(opts[j].c);
    refs.current[j]?.focus();
  };
  return (
    <div>
      <p id="theme-label" className="font-bold">
        Theme
      </p>
      <div role="radiogroup" aria-labelledby="theme-label" aria-describedby="theme-hint" className="mt-2 grid grid-cols-3 gap-1 rounded-pill border-[1.5px] border-line-strong p-1">
        {opts.map(({ c, label, Icon }, i) => {
          const on = current === c;
          return (
            <button
              key={c}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={on || (current === null && i === 0) ? 0 : -1}
              onClick={() => choose(c)}
              onKeyDown={(e) => {
                const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
                if (step) {
                  e.preventDefault();
                  move(i + step);
                }
              }}
              className={cn(
                "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-pill px-3 font-bold",
                on ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-surface-raised"
              )}
            >
              <Icon aria-hidden="true" className="size-4" />
              {label}
            </button>
          );
        })}
      </div>
      <p id="theme-hint" className="mt-2 text-sm text-muted-foreground">
        Device follows your phone or computer setting. Your pick stays on this device.
      </p>
    </div>
  );
}
