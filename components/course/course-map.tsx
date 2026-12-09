"use client";

import { prefersLessMotion } from "@/lib/motion";
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Check, Clock, Crown, Lock } from "lucide-react";
import { useLockView } from "@/lib/audience-client";
import { needsLabel, nextUp } from "@/lib/progress";
import type { Needed } from "@/lib/locks";
import { labelSide, linkPath, nodeState, nodeX, solidLink, unitInView, type NodeState } from "@/lib/course-path";
import { UNIT_JUMP_EVENT, UnitBar, UnitSidebar, navUnits } from "@/components/course/unit-nav";
import { Badge } from "@/components/ui/badge";
import { UnitProgress } from "@/components/progress/lock";
import { NewTag } from "@/components/progress/new-this-week";
import { cn } from "@/lib/utils";

export type MapLesson = { n: number; label: string; title: string; slug: string; minutes: number; summary: string; chain: Needed[] };
export type MapUnit = {
  /** Fixed key (anchors, data-unit). */
  unit: number;
  /** The number learners see; units arrive sorted by it. */
  position: number;
  slug: string;
  title: string;
  blurb: string;
  premium: boolean;
  releaseOn: string | null;
  suggestedFirst: { unit: number; position: number; title: string }[];
  lessons: MapLesson[];
};

const LINK_H = 36; // px between one node row and the next

/** /course: every unit's lessons on one winding path. Done, you are here, open, locked. */
export function CourseMap({ units: given, children }: { units: MapUnit[]; children?: React.ReactNode }) {
  // Same lock rule as the lessons: adults open units 3 and 4 early (Brief #34), so those lessons carry
  // no chain for them. Nothing is decided until both progress and age are known.
  const view = useLockView();
  const done = view?.done ?? null;
  const units = React.useMemo(
    () => (view ? given.map((u) => ({ ...u, lessons: u.lessons.map((l) => ({ ...l, chain: view.chainOf(l.n, l.chain) })) })) : given),
    // view is a fresh object each render; its inputs are what matter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [given, view?.done, view?.audience]
  );
  const all = units.flatMap((u) => u.lessons);
  const current = done ? nextUp(all.map((l) => ({ ...l, chain: l.chain.map((c) => c.n) })), done)?.n ?? null : null;
  const stateOf = (l: MapLesson): NodeState =>
    done ? nodeState(l.n, l.chain.map((c) => c.n), done, current) : l.chain.length ? "locked" : "open";
  const count = done ? all.filter((l) => done.includes(l.n)).length : 0;
  const here = React.useRef<HTMLLIElement>(null);

  // Bring "You are here" into view once, unless the address names a place or the learner prefers less motion.
  const scrolled = React.useRef(false);
  React.useEffect(() => {
    if (scrolled.current || current === null || !here.current) return;
    scrolled.current = true;
    if (window.location.hash || prefersLessMotion()) return;
    here.current.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [current]);

  // The unit in view: the last unit section whose top has passed under the header and bar.
  const [inView, setInView] = React.useState<number | null>(units[0]?.unit ?? null);
  React.useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const line = window.innerWidth >= 1024 ? 140 : 200;
      const tops = [...document.querySelectorAll<HTMLElement>("section[data-unit]")].map((el) => ({ unit: Number(el.dataset.unit), top: el.getBoundingClientRect().top }));
      setInView(unitInView(tops, line));
    };
    // A unit picked in the bar or sidebar stays marked until the learner scrolls again themselves.
    let pinned: number | null = null;
    const onScroll = () => {
      if (pinned !== null) return;
      if (!frame) frame = requestAnimationFrame(measure);
    };
    const onJump = (e: Event) => {
      pinned = (e as CustomEvent<{ unit: number }>).detail.unit;
      setInView(pinned);
    };
    const release = () => {
      pinned = null;
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener(UNIT_JUMP_EVENT, onJump);
    // The learner's own scrolling (wheel, touch, keys) lets the marker follow the page again.
    for (const ev of ["wheel", "touchstart", "keydown"]) window.addEventListener(ev, release, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener(UNIT_JUMP_EVENT, onJump);
      for (const ev of ["wheel", "touchstart", "keydown"]) window.removeEventListener(ev, release);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  const nav = navUnits(units, done, current);

  return (
    <div className="lg:flex lg:gap-8">
      <UnitSidebar list={nav} inView={inView} />
      <div className="min-w-0 flex-1">
      <h1 className="text-[28px] font-extrabold leading-9 sm:text-3xl">Course map</h1>
      <p className="mt-1 text-sm font-bold text-muted-foreground">{done ? `${count} of ${all.length} lessons done` : `${all.length} lessons`}</p>
      <UnitBar list={nav} inView={inView} />
      <div className="ls-mapgrid -mx-[var(--space-page)] mt-6 grid gap-10 px-[var(--space-page)] py-4 sm:-mx-4 sm:rounded-lg sm:px-4">
        {units.map((u) => {
          const hasCurrent = u.lessons.some((l) => l.n === current);
          return (
            <section key={u.unit} aria-labelledby={`unit-${u.unit}-title`} data-unit={u.unit}>
              <div
                className={cn(
                  "flex flex-col gap-1.5 rounded-lg px-4 py-3 sm:px-6 sm:py-4",
                  hasCurrent ? "bg-brand-soft shadow-card" : "border bg-card shadow-card"
                )}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-muted-foreground">Unit {u.position}</p>
                  <NewTag releaseOn={u.releaseOn} />
                  {u.premium && (
                    <Badge variant="premium">
                      <Crown aria-hidden="true" className="size-3.5" /> Premium · free in beta
                    </Badge>
                  )}
                </div>
                <h2 id={`unit-${u.unit}-title`} tabIndex={-1} className="scroll-mt-[54px] text-[24px] font-extrabold leading-8 sm:text-[26px] lg:scroll-mt-0">
                  {u.title}
                </h2>
                <div className="flex items-center gap-4">
                  <div className="flex-1">
                    <UnitProgress lessons={u.lessons.map((l) => l.n)} pill />
                  </div>
                  <Link
                    href={`/units/${u.slug}`}
                    className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-sm text-sm font-bold text-brand-ink underline underline-offset-4 hover:no-underline"
                  >
                    Unit {u.position} summary <ArrowRight aria-hidden="true" className="size-4" />
                  </Link>
                </div>
              </div>
              {u.blurb && <p className="mt-3 text-muted-foreground">{u.blurb}</p>}
              {u.suggestedFirst.length > 0 && (
                <p className="mt-1 text-sm">
                  Suggested first:{" "}
                  {u.suggestedFirst.map((s, i) => (
                    <span key={s.unit}>
                      {i > 0 && ", "}
                      <a href={`#unit-${s.unit}-title`} className="inline-flex min-h-11 items-center font-bold text-brand-ink underline underline-offset-2">
                        Unit {s.position} · {s.title}
                      </a>
                    </span>
                  ))}
                  . You can start here too.
                </p>
              )}

              <ol className="mx-auto mt-6 max-w-md">
                {u.lessons.map((l, i) => {
                  const st = stateOf(l);
                  const next = u.lessons[i + 1];
                  const missing = done ? l.chain.filter((c) => !done.includes(c.n)).map((c) => c.label) : [];
                  return (
                    <li key={l.n} ref={st === "current" ? here : undefined} className="scroll-mt-24">
                      <PathRow lesson={l} i={i} state={st} missing={missing} />
                      {st === "current" && <NodeCard lesson={l} />}
                      {next && (
                        <svg aria-hidden="true" viewBox={`0 0 100 ${LINK_H}`} preserveAspectRatio="none" className="block w-full" style={{ height: LINK_H }}>
                          <path
                            d={linkPath(i, LINK_H)}
                            fill="none"
                            vectorEffect="non-scaling-stroke"
                            stroke={solidLink(st, stateOf(next)) ? "var(--primary)" : "var(--line-strong)"}
                            strokeWidth={solidLink(st, stateOf(next)) ? 5 : 2.5}
                            style={solidLink(st, stateOf(next)) ? { filter: "drop-shadow(0 0 var(--svg-glow) var(--primary))" } : undefined}
                            strokeDasharray={solidLink(st, stateOf(next)) ? undefined : "2 7"}
                            strokeLinecap="round"
                          />
                        </svg>
                      )}
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
      </div>
      {children}
      </div>
    </div>
  );
}

/** One stop on the path: the whole row is one link (node + label), 56px or more tall. */
function PathRow({ lesson: l, i, state, missing }: { lesson: MapLesson; i: number; state: NodeState; missing: string[] }) {
  const x = nodeX(i);
  const side = labelSide(i);
  const size = state === "current" ? 68 : 56;
  const status =
    state === "done" ? (
      <>
        <span className="font-bold text-success">Done</span> · Redo lesson
      </>
    ) : state === "locked" && missing.length ? (
      <>Locked: {needsLabel(missing)}</>
    ) : state === "current" ? (
      <>
        <span className="font-bold text-brand-ink">You are here</span> · Start lesson
      </>
    ) : (
      <>
        {l.minutes} min · Start lesson
      </>
    );
  return (
    <Link
      href={`/lessons/${l.slug}`}
      className="group relative flex items-center rounded-md hover:bg-surface-raised/60"
      style={{ minHeight: size + 8, marginTop: state === "current" ? 26 : undefined }}
    >
      {/* Text first in the DOM (screen readers hear "Lesson 1.5, Fair or unfair?, You are here"). */}
      <span
        className={cn("flex flex-col py-1 leading-tight", side === "right" ? "text-left" : "items-end text-right")}
        style={side === "right" ? { marginLeft: `calc(${x}% + ${size / 2 + 12}px)` } : { marginLeft: 0, width: `calc(${x}% - ${size / 2 + 12}px)` }}
      >
        <span className="text-[13px] font-bold text-muted-foreground">
          <span className="sr-only">Lesson </span>
          {l.label}
        </span>
        <span className={cn("font-bold", state === "locked" && "text-muted-foreground")}>{l.title}</span>
        <span className="text-[13px] text-muted-foreground">{status}</span>
      </span>
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-pill font-extrabold",
          state === "done" && "node-done-glow border-2 border-primary bg-brand-soft text-brand-ink",
          state === "current" && "node-here-glow bg-primary text-primary-foreground outline-2 outline-offset-2 outline-primary outline",
          state === "open" && "border-2 border-line-strong bg-card text-foreground",
          state === "locked" && "border-2 border-dashed border-line-strong bg-surface-sunken text-ink-faint"
        )}
        style={{ left: `${x}%`, width: size, height: size }}
      >
        {state === "done" ? <Check className="size-6" strokeWidth={3} /> : state === "locked" ? <Lock className="size-5" /> : l.label}
        {state === "current" && (
          <span className="absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap rounded-pill bg-primary px-2.5 py-0.5 text-[13px] font-extrabold tracking-[0.08em] text-primary-foreground">
            YOU ARE HERE
          </span>
        )}
      </span>
    </Link>
  );
}

/** Under "You are here": the lesson's card with one Start button. */
function NodeCard({ lesson: l }: { lesson: MapLesson }) {
  return (
    <div className="node-card mt-2 rounded-lg border-[1.5px] border-primary bg-card p-4">
      <p className="flex items-center gap-1 text-[13px] font-semibold text-muted-foreground">
        {l.label} · <Clock aria-hidden="true" className="size-3.5" /> {l.minutes} min · +10 XP
      </p>
      <p className="mt-1 font-display text-[21px] font-bold leading-7">{l.title}</p>
      {l.summary && <p className="mt-1 text-muted-foreground">{l.summary}</p>}
      <Link
        href={`/lessons/${l.slug}`}
        className="group mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-md border-[1.5px] border-primary bg-primary px-5 font-bold text-primary-foreground shadow-glow-brand hover:bg-primary/90"
      >
        Start lesson <span className="sr-only">{l.label} {l.title}</span>
        <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-1" />
      </Link>
    </div>
  );
}
