"use client";

import { prefersLessMotion } from "@/lib/motion";
import * as React from "react";
import { Check, ChevronDown, Crown, Lock, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { CLEARED_EVENT } from "@/lib/age-client";
import { COURSE_NAV_KEY, type CourseNavState } from "@/lib/course-nav";
import { navLabel, unitState, type UnitState } from "@/lib/course-path";
import { needsLabel } from "@/lib/progress";
import { NewTag } from "@/components/progress/new-this-week";
import type { MapUnit } from "@/components/course/course-map";
import { cn } from "@/lib/utils";

export type NavUnit = { u: MapUnit; state: UnitState; doneCount: number; status: string };

/** Per unit: its state and the short status line ("4 of 8 done", "All 8 done", "Needs lessons 2.1 and 2.4 first"). */
export function navUnits(units: MapUnit[], done: readonly number[] | null, current: number | null): NavUnit[] {
  return units.map((u) => {
    const d = done ?? [];
    const state: UnitState = done ? unitState(u.lessons.map((l) => ({ n: l.n, chain: l.chain.map((c) => c.n) })), d, current) : "open";
    const doneCount = u.lessons.filter((l) => d.includes(l.n)).length;
    const total = u.lessons.length;
    let status = done ? (state === "done" ? `All ${total} done` : `${doneCount} of ${total} done`) : `${total} lessons`;
    if (state === "locked") {
      const first = u.lessons[0];
      status = `${needsLabel(first.chain.filter((c) => !d.includes(c.n)).map((c) => c.label))} first`;
    }
    if (state !== "done" && state !== "here" && u.suggestedFirst.length) status += ` · Suggested first: ${u.suggestedFirst.map((s) => `Unit ${s.position}`).join(", ")}`;
    return { u, state, doneCount, status };
  });
}

/** The state disc: a check (done), the number (here: filled), the number (open), or a lock (locked). */
function Disc({ n, size = 32 }: { n: NavUnit; size?: number }) {
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={cn(
        "flex shrink-0 items-center justify-center rounded-pill text-[13px] font-extrabold",
        n.state === "done" && "border-2 border-primary bg-brand-soft text-brand-ink",
        n.state === "here" && "bg-primary text-primary-foreground",
        n.state === "open" && "border-2 border-line-strong bg-card",
        n.state === "locked" && "border-2 border-dashed border-line-strong bg-surface-sunken text-ink-faint"
      )}
    >
      {n.state === "done" ? <Check className="size-4" strokeWidth={3} /> : n.state === "locked" ? <Lock className="size-3.5" /> : n.u.position}
    </span>
  );
}

const stateWords: Record<UnitState, string> = { done: "done", here: "you are here", open: "", locked: "locked" };

/** One unit in the list or sidebar: a 44px+ link to its heading. */
function UnitRow({ n, inView, onPick }: { n: NavUnit; inView: boolean; onPick: (unit: number) => void }) {
  const total = n.u.lessons.length;
  return (
    <a
      href={`#unit-${n.u.unit}-title`}
      aria-current={inView ? "location" : undefined}
      onClick={(e) => {
        e.preventDefault();
        onPick(n.u.unit);
      }}
      className={cn(
        "flex min-h-11 gap-3 rounded-md border-[1.5px] p-2.5",
        n.state === "here" ? "border-primary bg-brand-soft" : inView ? "border-line-strong bg-surface-raised" : "border-transparent hover:bg-surface-raised"
      )}
    >
      <Disc n={n} />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex flex-wrap items-center gap-1.5 text-[13px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
          Unit {n.u.position}
          {n.u.premium && (
            <span className="inline-flex items-center gap-1 rounded-pill border border-gold bg-progress-soft px-1.5 text-[13px] normal-case tracking-normal text-gold">
              <Crown aria-hidden="true" className="size-3" /> Premium
            </span>
          )}
          <NewTag releaseOn={n.u.releaseOn} />
          {n.state === "here" && <span className="rounded-pill bg-primary px-1.5 text-[13px] normal-case tracking-normal text-primary-foreground">You are here</span>}
        </span>
        <span className={cn("font-bold leading-snug", n.state === "locked" && "text-muted-foreground")}>{n.u.title}</span>
        <span aria-hidden="true" className="block h-1 overflow-hidden rounded-pill bg-surface-sunken">
          <span className="block h-full rounded-pill bg-primary" style={{ width: `${total ? (n.doneCount / total) * 100 : 0}%` }} />
        </span>
        <span className={cn("text-[13px]", n.state === "here" ? "font-semibold text-brand-ink" : "text-muted-foreground")}>
          {n.status}
          {stateWords[n.state] && n.state !== "here" && <span className="sr-only"> ({stateWords[n.state]})</span>}
        </span>
      </span>
    </a>
  );
}

/** Scroll to a unit's heading and move focus there (instant with reduced motion). */
export const UNIT_JUMP_EVENT = "ai-academy:unit-jump";
export function jumpToUnit(unit: number) {
  const h = document.getElementById(`unit-${unit}-title`);
  if (!h) return;
  // The picked unit stays marked even if the page can't scroll far enough to bring it to the top.
  window.dispatchEvent(new CustomEvent(UNIT_JUMP_EVENT, { detail: { unit } }));
  const reduce = prefersLessMotion();
  h.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
  h.focus({ preventScroll: true });
  history.replaceState(null, "", `#unit-${unit}-title`);
}

/** Phones and tablets under 1024px: the pinned bar with the unit in view, and a list to jump. */
export function UnitBar({ list, inView }: { list: NavUnit[]; inView: number | null }) {
  const [open, setOpen] = React.useState(false);
  const button = React.useRef<HTMLButtonElement>(null);
  const panel = React.useRef<HTMLDivElement>(null);
  const cur = list.find((n) => n.u.unit === inView) ?? list[0];
  const listId = React.useId();

  const close = React.useCallback((refocus: boolean) => {
    setOpen(false);
    if (refocus) button.current?.focus();
  }, []);
  React.useEffect(() => {
    if (!open) return;
    // Focus the unit in view (or the first row) when the list opens.
    const rows = panel.current?.querySelectorAll<HTMLAnchorElement>("a");
    const pick = panel.current?.querySelector<HTMLAnchorElement>('a[aria-current="location"]') ?? rows?.[0];
    pick?.focus({ preventScroll: true });
    pick?.scrollIntoView({ block: "nearest" });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close(true);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, close]);
  if (!cur) return null;
  const total = cur.u.lessons.length;

  return (
    <div
      className="sticky top-[61px] z-20 -mx-[var(--space-page)] mt-3 sm:-mx-8 lg:hidden"
      onBlur={(e) => {
        // Tabbing out of the bar and list closes the list. Only when focus really moves somewhere else:
        // on iPhones a tap on the bar doesn't focus it (relatedTarget is null), and closing here made
        // the bar's own tap reopen the list.
        const to = e.relatedTarget as Node | null;
        if (open && to && !e.currentTarget.contains(to)) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((o) => !o)}
        className="relative z-10 flex min-h-14 w-full items-center gap-2.5 border-b border-border bg-background/95 px-[var(--space-page)] text-left backdrop-blur sm:px-8"
      >
        <Disc n={cur} size={28} />
        <span className="min-w-0 flex-1 truncate font-bold">{navLabel(cur.u.position, cur.u.title)}</span>
        <ChevronDown aria-hidden="true" className={cn("size-5 shrink-0 transition-transform", open && "rotate-180")} />
        <span className="shrink-0 text-[13px] font-semibold text-muted-foreground">
          {cur.doneCount} of {total} done
        </span>
        <span className="sr-only">. {open ? "Close" : "Open"} the list of units</span>
        <span aria-hidden="true" className="absolute bottom-0 left-0 h-[3px] bg-primary" style={{ width: `${total ? (cur.doneCount / total) * 100 : 0}%` }} />
      </button>
      {open && (
        <>
          <div
            aria-hidden="true"
            className="unit-scrim fixed inset-0 z-0 bg-black/50"
            // Keep focus from dropping to the page on press; closing sends it back to the bar.
            onPointerDown={(e) => {
              e.preventDefault();
              close(true);
            }}
          />
          <div ref={panel} id={listId} className="unit-list absolute inset-x-0 top-full z-10 max-h-[70vh] overflow-y-auto border-b border-border bg-surface-raised px-2 pb-3 pt-2 shadow-raised">
            <p className="px-2 pb-2 text-[13px] font-semibold text-muted-foreground">
              {list.length} units · tap one to jump there
            </p>
            <ul className="grid gap-1.5">
              {list.map((n) => (
                <li key={n.u.unit}>
                  <UnitRow
                    n={n}
                    inView={n.u.unit === inView}
                    onPick={(unit) => {
                      setOpen(false);
                      // Jump once the list has closed, so nothing moves under the scroll.
                      requestAnimationFrame(() => jumpToUnit(unit));
                    }}
                  />
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
      {!open && <span id={listId} hidden />}
    </div>
  );
}

// --- Desktop sidebar (1024px and up), open or collapsed to a rail; the choice is saved. ---

function readNav(): CourseNavState {
  return document.documentElement.dataset.courseNav === "rail" ? "rail" : "open";
}
const NAV_EVENT = "ai-academy:course-nav";
function subscribeNav(cb: () => void) {
  const onCleared = () => {
    delete document.documentElement.dataset.courseNav;
    cb();
  };
  window.addEventListener(NAV_EVENT, cb);
  window.addEventListener(CLEARED_EVENT, onCleared);
  return () => {
    window.removeEventListener(NAV_EVENT, cb);
    window.removeEventListener(CLEARED_EVENT, onCleared);
  };
}
function setNav(v: CourseNavState) {
  if (v === "rail") document.documentElement.dataset.courseNav = "rail";
  else delete document.documentElement.dataset.courseNav;
  try {
    window.localStorage.setItem(COURSE_NAV_KEY, v);
  } catch {
    /* storage blocked: still switch for this visit */
  }
  window.dispatchEvent(new Event(NAV_EVENT));
}

export function UnitSidebar({ list, inView }: { list: NavUnit[]; inView: number | null }) {
  const nav = React.useSyncExternalStore(subscribeNav, readNav, () => "open" as CourseNavState);
  const rail = nav === "rail";
  const listId = React.useId();
  const railId = React.useId();
  // Both views are in the page; CSS shows one from <html data-course-nav> (set before paint), so nothing jumps.
  return (
    <nav aria-label="Units" className="unit-sidebar sticky top-[61px] hidden max-h-[calc(100dvh-61px)] shrink-0 self-start overflow-y-auto border-r border-border pb-6 pr-3 pt-4 lg:block">
      <div className="nav-open-view mb-2 flex items-center justify-between gap-2 pl-1">
        <h2 className="font-sans text-base font-bold">Units</h2>
        <button
          type="button"
          aria-expanded={!rail}
          aria-controls={listId}
          onClick={() => setNav("rail")}
          className="flex size-11 items-center justify-center rounded-md border-[1.5px] border-line-strong hover:bg-surface-raised"
        >
          <PanelLeftClose aria-hidden="true" className="size-5" />
          <span className="sr-only">Collapse the unit list</span>
        </button>
      </div>
      <div className="nav-rail-view mb-2 flex justify-center">
        <h2 className="sr-only">Units</h2>
        <button
          type="button"
          aria-expanded={!rail}
          aria-controls={railId}
          onClick={() => setNav("open")}
          className="flex size-11 items-center justify-center rounded-md border-[1.5px] border-line-strong hover:bg-surface-raised"
        >
          <PanelLeftOpen aria-hidden="true" className="size-5" />
          <span className="sr-only">Show the unit list</span>
        </button>
      </div>
      <ul id={listId} className="nav-open-view grid gap-1.5">
        {list.map((n) => (
          <li key={n.u.unit}>
            <UnitRow n={n} inView={n.u.unit === inView} onPick={jumpToUnit} />
          </li>
        ))}
      </ul>
      <ul id={railId} className="nav-rail-view grid justify-items-center gap-2">
        {list.map((n) => (
          <li key={n.u.unit}>
            <a
              href={`#unit-${n.u.unit}-title`}
              aria-current={n.u.unit === inView ? "location" : undefined}
              aria-label={`${navLabel(n.u.position, n.u.title)} · ${n.state === "here" ? "You are here · " : ""}${n.status}`}
              onClick={(e) => {
                e.preventDefault();
                jumpToUnit(n.u.unit);
              }}
              className={cn("group relative flex size-12 items-center justify-center rounded-pill", n.u.unit === inView && "ring-2 ring-line-strong")}
            >
              <Disc n={n} size={40} />
              <span aria-hidden="true" className="pointer-events-none absolute left-full top-1/2 z-30 ml-3 hidden -translate-y-1/2 whitespace-nowrap rounded-md border bg-surface-raised px-3 py-1.5 text-sm font-semibold shadow-raised group-hover:block group-focus-visible:block">
                {navLabel(n.u.position, n.u.title)} · {n.status}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
