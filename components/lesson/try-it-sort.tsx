"use client";

import * as React from "react";
import { Check, FlaskConical, RotateCcw, Sparkles, Undo2 } from "lucide-react";
import type { TryIt, TryItItem } from "@/lib/lessons";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { prefersLessMotion } from "@/lib/motion";
import { shuffledNotInOrder } from "@/lib/quiz";
import { useClientOnce } from "@/lib/use-client-once";
import { cn } from "@/lib/utils";
import { AudienceText } from "@/components/audience/audience-text";

/**
 * "Try it" / "Break it" sorting game (Brief #22): illustrated cards and buckets.
 * Three ways to sort, all equal:
 *  - drag a card onto a bucket (mouse or pen at once; touch after a short press, so swiping still scrolls),
 *  - tap a card, then tap a bucket,
 *  - keyboard: Tab to a card, Space or Enter to pick it up, Tab to a bucket, Enter to drop, Esc to put it back.
 * A sorted card shows in its bucket as a chip; pick the chip up to move it. Feedback ("why") shows for the
 * last card placed. Nothing is saved.
 * Cards show in a fresh random order on every page load, never the file's order (Itai, Dec 4). The order is
 * picked in the browser after hydration; until then the cards keep their space but stay hidden.
 */

// Bucket colours in order: green, blue, orange, gold. Each pairs a strong token with its soft fill.
const TONES = [
  { box: "border-success bg-success-soft shadow-[var(--glow-bucket-learn)]", text: "text-success" },
  { box: "border-xp bg-xp-soft shadow-[var(--glow-bucket-rule)]", text: "text-xp" },
  { box: "border-streak bg-streak-soft shadow-[var(--glow-streak)]", text: "text-streak" },
  { box: "border-gold bg-progress-soft shadow-[var(--glow-gold)]", text: "text-gold" },
] as const;

// In a status message, text after this mark is read to screen readers only (it's shown elsewhere).
const HEAR_ONLY = "\u0001";
const TOUCH_HOLD_MS = 250; // touch: hold this long before a drag starts (a quick swipe scrolls instead)
const DRAG_PX = 6; // mouse or pen: move this far before a press becomes a drag

type Drag = { id: string; x: number; y: number; w: number; over: string | null };

function Icon({ item, size }: { item: TryItItem; size: number }) {
  if (!item.iconSvg) return null;
  // The SVG is our own, checked at build time (no scripts, no outside links) and marked aria-hidden.
  return <span aria-hidden="true" className="sort-icon flex items-center justify-center" style={{ width: size, height: size }} dangerouslySetInnerHTML={{ __html: item.iconSvg }} />;
}

/** "Q: … A: …" cards read as two lines (a generic rule: any card text with both, no schema field). */
const QA = /^Q:\s*(.+?)\s+A:\s*(.+)$/s;
function CardText({ text, className }: { text: string; className?: string }) {
  const m = text.match(QA);
  if (!m) return <span className={className}>{text}</span>;
  return (
    <span className={cn(className, "flex flex-col gap-0.5 text-left")}>
      <span>
        <span className="font-extrabold text-muted-foreground">Q:</span> {m[1]}
      </span>
      <span>
        <span className="font-extrabold text-muted-foreground">A:</span> {m[2]}
      </span>
    </span>
  );
}

/** A card's name for the status line: a Q/A card goes by its question. */
const shortText = (text: string) => text.match(QA)?.[1].replace(/^/, "Q: ") ?? text;

export function TryItSort({ tryIt, place = "try" }: { tryIt: TryIt; place?: "try" | "breaks" }) {
  const titleId = React.useId();
  const hintId = React.useId();
  const title = tryIt.title || (place === "try" ? "Try it" : "Break it");
  const HeadIcon = place === "try" ? Sparkles : FlaskConical;
  const [choices, setChoices] = React.useState<Record<string, string>>({});
  const [picked, setPicked] = React.useState<string | null>(null);
  const [last, setLast] = React.useState<string | null>(null);
  const [drag, setDrag] = React.useState<Drag | null>(null);
  const [status, setStatus] = React.useState("");
  const cardRefs = React.useRef<Record<string, HTMLButtonElement | null>>({});
  const binRefs = React.useRef<Record<string, HTMLButtonElement | null>>({});
  const rootRef = React.useRef<HTMLElement>(null);
  const suppressClick = React.useRef(false);

  // items: file order (scores and lookups); shown: this page load's random order (what's on screen and focus order).
  const items = tryIt.items;
  const order = useClientOnce(() => shuffledNotInOrder(items));
  const shown = order ?? items;
  const total = items.length;
  const sorted = Object.keys(choices).length;
  const right = items.filter((it) => choices[it.id] === it.answer).length;
  const done = sorted === total;
  const pool = shown.filter((it) => !choices[it.id]);
  const byId = (id: string | null) => items.find((it) => it.id === id);
  const binLabel = (key: string) => tryIt.bins.find((b) => b.key === key)?.label ?? key;
  const lastItem = byId(last);

  const pick = (id: string | null) => {
    setPicked(id);
    const it = byId(id);
    setStatus(it ? `Picked: ${it.text}. Now tap a bucket, or drag it there.` : "");
  };

  /** Puts a card in a bucket, gives feedback, and moves focus on so the keyboard flow keeps going. */
  const drop = (id: string, bin: string, how: "tap" | "drag") => {
    const it = byId(id);
    if (!it) return;
    const next = { ...choices, [id]: bin };
    setChoices(next);
    setPicked(null);
    setLast(id);
    const ok = it.answer === bin;
    // The status line is the only live region: it says where the card went, right or not, and why.
    const all = items.every((x) => next[x.id]);
    const matched = items.filter((x) => next[x.id] === x.answer).length;
    setStatus(`Put “${shortText(it.text)}” in ${binLabel(bin)}. ${ok ? "Right." : `Not quite. It's more "${binLabel(it.answer)}".`}${HEAR_ONLY}${it.why}${all ? ` You sorted all ${items.length}: ${matched} matched.` : ""}`);
    if (how === "tap") {
      // Focus the next card still to sort, or stay on the bucket when all are sorted.
      const nextCard = shown.find((x) => !next[x.id] && x.id !== id);
      requestAnimationFrame(() => (nextCard ? cardRefs.current[nextCard.id] : binRefs.current[bin])?.focus());
    }
  };

  const cancel = () => {
    if (!picked) return;
    const id = picked;
    pick(null);
    setStatus("Put back.");
    requestAnimationFrame(() => cardRefs.current[id]?.focus());
  };

  // Esc anywhere in the game puts a picked card back.
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape" && picked) {
      e.preventDefault();
      cancel();
    }
  };

  // ---- Pointer drag (mouse, pen and touch) ----
  const press = React.useRef<{ id: string; x: number; y: number; type: string; timer: number | null; started: boolean; el: HTMLElement } | null>(null);

  const binAt = (x: number, y: number): string | null => {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-sort-bin]");
    return el && rootRef.current?.contains(el) ? el.dataset.sortBin ?? null : null;
  };

  const startDrag = (x: number, y: number) => {
    const p = press.current;
    if (!p) return;
    p.started = true;
    suppressClick.current = true;
    setPicked(p.id);
    setDrag({ id: p.id, x, y, w: Math.min(p.el.getBoundingClientRect().width, 200), over: binAt(x, y) });
    setStatus(`Dragging: ${byId(p.id)?.text}. Drop it on a bucket.`);
  };

  const onPointerDown = (id: string) => (e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    const el = e.currentTarget;
    press.current = { id, x: e.clientX, y: e.clientY, type: e.pointerType, timer: null, started: false, el };
    if (e.pointerType === "touch") {
      press.current.timer = window.setTimeout(() => startDrag(press.current!.x, press.current!.y), TOUCH_HOLD_MS);
    }
  };

  React.useEffect(() => {
    let raf = 0;
    let lastY = 0;
    const edgeScroll = () => {
      const edge = 64;
      const dy = lastY < edge ? -12 : lastY > window.innerHeight - edge ? 12 : 0;
      if (dy && press.current?.started) {
        window.scrollBy(0, dy);
        raf = requestAnimationFrame(edgeScroll);
      } else raf = 0;
    };
    const move = (e: PointerEvent) => {
      const p = press.current;
      if (!p) return;
      if (!p.started) {
        const far = Math.hypot(e.clientX - p.x, e.clientY - p.y) > DRAG_PX;
        if (p.type === "touch") {
          // Moved before the hold: it's a scroll, not a drag.
          if (far && p.timer) {
            clearTimeout(p.timer);
            press.current = null;
          }
          return;
        }
        if (!far) return;
        startDrag(e.clientX, e.clientY);
      }
      lastY = e.clientY;
      setDrag((d) => (d ? { ...d, x: e.clientX, y: e.clientY, over: binAt(e.clientX, e.clientY) } : d));
      if (!raf) raf = requestAnimationFrame(edgeScroll);
    };
    const up = (e: PointerEvent) => {
      const p = press.current;
      press.current = null;
      if (!p) return;
      if (p.timer) clearTimeout(p.timer);
      if (!p.started) return;
      const bin = e.type === "pointerup" ? binAt(e.clientX, e.clientY) : null;
      setDrag(null);
      if (bin) drop(p.id, bin, "drag");
      else {
        setPicked(null);
        setStatus("Put back.");
      }
      // The click that follows a drag must not pick the card up again.
      window.setTimeout(() => (suppressClick.current = false), 0);
    };
    // While a touch drag is on, stop the page from scrolling under the finger.
    const noScroll = (e: TouchEvent) => {
      if (press.current?.started) e.preventDefault();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("touchmove", noScroll, { passive: false });
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("touchmove", noScroll);
      if (raf) cancelAnimationFrame(raf);
    };
    // drop/startDrag read the latest state through closures re-made each render; re-subscribe when it changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [choices, items]);

  const lift = !prefersLessMotionSafe();
  const binCols = tryIt.bins.length === 2 ? "grid-cols-2" : tryIt.bins.length === 3 ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-2 lg:grid-cols-4";

  return (
    <section
      ref={rootRef}
      aria-labelledby={titleId}
      onKeyDown={onKeyDown}
      className={cn("rounded-lg border-[1.5px] p-4 sm:p-6", place === "try" ? "border-line-strong bg-card shadow-card" : "border-retry bg-retry-soft")}
    >
      <div className="flex items-center gap-2">
        <HeadIcon aria-hidden="true" className={cn("size-5", place === "try" ? "text-primary" : "text-retry")} />
        <h2 id={titleId} className="text-[21px] font-bold leading-7">{title}</h2>
      </div>
      <p className="mt-2 max-w-[var(--measure)]"><AudienceText text={tryIt.prompt} /></p>

      <div className="mt-4 flex items-center gap-3">
        <Progress value={(sorted / total) * 100} label="Cards sorted" />
        <span className="shrink-0 text-sm font-semibold tabular-nums">
          {sorted}/{total} sorted
        </span>
      </div>

      {pool.length > 0 && (
        <ul aria-label={`Cards to sort, ${pool.length} left`} aria-busy={!order} className={cn("js-shuffle mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4", !order && "invisible")}>
          {pool.map((item) => {
            const on = picked === item.id;
            const ghost = drag?.id === item.id;
            return (
              <li key={item.id}>
                <button
                  ref={(el) => {
                    cardRefs.current[item.id] = el;
                  }}
                  type="button"
                  aria-pressed={on}
                  aria-describedby={hintId}
                  onPointerDown={onPointerDown(item.id)}
                  onClick={() => {
                    if (suppressClick.current) return;
                    pick(on ? null : item.id);
                  }}
                  onContextMenu={(e) => press.current?.type === "touch" && e.preventDefault()}
                  className={cn(
                    "sort-card flex h-full min-h-32 w-full cursor-grab select-none flex-col items-center gap-1.5 rounded-lg bg-card px-2 py-2.5 text-center [-webkit-touch-callout:none]",
                    on ? "border-2 border-primary shadow-[var(--ring-focus),var(--shadow-raised)]" : "border-[1.5px] border-line-strong shadow-card",
                    on && lift && "sort-lift -translate-y-1 -rotate-2",
                    ghost && "opacity-40"
                  )}
                >
                  {item.iconSvg && (
                    <span className="flex h-16 w-[72px] items-center justify-center rounded-md bg-surface-sunken">
                      <Icon item={item} size={48} />
                    </span>
                  )}
                  <CardText text={item.text} className="w-full text-sm font-bold leading-[18px]" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <p role="status" className="mt-4 min-h-11 rounded-md bg-surface-sunken px-3 py-2.5 text-sm leading-5">
        {status ? (
          status.startsWith("Picked: ") ? (
            <>
              <b>Picked:</b> {status.slice(8)}
            </>
          ) : (
            <>
              {status.split(HEAR_ONLY)[0]}
              {/* The "why" and the summary are on screen below; screen readers hear them here, once. */}
              {status.includes(HEAR_ONLY) && <span className="sr-only"> {status.split(HEAR_ONLY)[1]}</span>}
            </>
          )
        ) : done ? (
          "All sorted. Pick up any card in a bucket to move it."
        ) : (
          "Tap a card to pick it up, then tap a bucket. Or drag it there."
        )}
      </p>

      <div className={cn("mt-3 grid gap-3", binCols)}>
        {tryIt.bins.map((bin, i) => {
          const tone = TONES[i % TONES.length];
          const inBin = shown.filter((it) => choices[it.id] === bin.key);
          const over = drag?.over === bin.key;
          const target = !!picked && choices[picked] !== bin.key;
          return (
            <div key={bin.key} data-sort-bin={bin.key} className={cn("relative flex min-h-40 flex-col gap-2 rounded-xl border-2 p-2 sm:p-3", tone.box, over && "ring-4 ring-[var(--ring)]")}>
              {/* The whole bucket is the drop button; the chips inside sit above it and are their own buttons. */}
              <button
                ref={(el) => {
                  binRefs.current[bin.key] = el;
                }}
                type="button"
                aria-label={`${bin.label}, ${inBin.length} ${inBin.length === 1 ? "card" : "cards"}.${picked ? " Put the picked card here." : ""}`}
                aria-disabled={!picked || undefined}
                onClick={() => {
                  if (!picked) {
                    setStatus("Pick a card first, then tap a bucket.");
                    return;
                  }
                  if (choices[picked] === bin.key) {
                    cancel();
                    return;
                  }
                  drop(picked, bin.key, "tap");
                }}
                className="absolute inset-0 rounded-[10px]"
              />
              <span className={cn("pointer-events-none relative text-sm font-extrabold", tone.text)}>{bin.label}</span>
              <ul className="pointer-events-none relative flex flex-col gap-1.5">
                {inBin.map((it) => {
                  const ok = it.answer === bin.key;
                  const on = picked === it.id;
                  return (
                    <li key={it.id}>
                      <button
                        type="button"
                        aria-pressed={on}
                        aria-label={`${it.text.replace(/[.!?]+$/, "")}: ${ok ? "right" : "not quite"}. Pick it up to move it.`}
                        onClick={() => pick(on ? null : it.id)}
                        className={cn(
                          // While another card is picked, a tap on a chip falls through to the bucket (it drops there).
                          (!picked || on) && "pointer-events-auto",
                          "flex min-h-11 w-full items-center gap-1.5 rounded-md bg-card py-1 pl-1 pr-1.5 text-left text-[13px] font-bold leading-4",
                          on ? "border-2 border-primary" : "border border-transparent"
                        )}
                      >
                        {/* The icon carries a small corner mark: a check (right) or a try-again arrow (not quite). */}
                        <span className="relative shrink-0">
                          {it.iconSvg ? <Icon item={it} size={26} /> : <span className="block size-[26px]" />}
                          <span aria-hidden="true" className={cn("absolute -bottom-1 -right-1 flex size-4 items-center justify-center rounded-full border border-card", ok ? "bg-success text-success-foreground" : "bg-retry text-retry-foreground")}>
                            {ok ? <Check className="size-3" strokeWidth={3} /> : <Undo2 className="size-3" strokeWidth={3} />}
                          </span>
                        </span>
                        <CardText text={it.text} className="min-w-0 flex-1" />
                      </button>
                    </li>
                  );
                })}
              </ul>
              <span aria-hidden="true" className="pointer-events-none relative mt-auto text-[13px] font-bold">
                {target ? "Tap to drop here" : inBin.length ? "" : "Empty"}
              </span>
            </div>
          );
        })}
      </div>

      {/* Shown, not announced: the status line above already said it. */}
      <div>
        {lastItem && choices[lastItem.id] && (
          <p className={cn("mt-3 rounded-md border-[1.5px] p-3 text-[15px] leading-[22px]", choices[lastItem.id] === lastItem.answer ? "border-success bg-success-soft" : "border-retry bg-retry-soft")}>
            <strong className={choices[lastItem.id] === lastItem.answer ? "text-success" : "text-retry"}>
              {choices[lastItem.id] === lastItem.answer ? "Right. " : `Hmm, it's more "${binLabel(lastItem.answer)}". `}
            </strong>
            {lastItem.why}
          </p>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        {done && (
          <p className="flex items-center gap-2 font-semibold">
            <Check aria-hidden="true" className="size-5 text-success" />
            You sorted all {total}: {right} matched. {right < total && "Pick up any card to move it and see why."}
          </p>
        )}
        {sorted > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setChoices({});
              setLast(null);
              pick(null);
              setStatus("Started over. All cards are back.");
              // The button disappears, so focus goes to the first card (not the top of the page).
              requestAnimationFrame(() => cardRefs.current[shown[0].id]?.focus());
            }}
          >
            <RotateCcw aria-hidden="true" /> Start over
          </Button>
        )}
      </div>

      <p id={hintId} className="mt-3 text-[13px] text-muted-foreground">
        Keyboard: Tab to a card, Space to pick it up, Tab to a bucket, Enter to drop. Esc puts it back.
      </p>

      {/* The card under your finger or mouse while dragging (decorative; the status line says what's happening). */}
      {drag && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-50 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 rounded-lg border-2 border-primary bg-card px-2 py-2 text-center shadow-[var(--shadow-raised)]"
          style={{ left: drag.x, top: drag.y, width: drag.w }}
        >
          {byId(drag.id) && <Icon item={byId(drag.id)!} size={40} />}
          <CardText text={byId(drag.id)?.text ?? ""} className="text-sm font-bold leading-[18px]" />
        </div>
      )}
    </section>
  );
}

// Read on the client only; the server render keeps the lift (it only shows once a card is picked).
function prefersLessMotionSafe() {
  return typeof window !== "undefined" && prefersLessMotion();
}
