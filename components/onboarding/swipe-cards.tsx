"use client";
// Brief #27 v2: swipe cards on intro screens 5, 6 and 8 (design/onboarding-v2/handoff.md section 3).
// Text above the picture, then the controls row (Previous · dots + hint · Next). Only the pictures slide;
// the text switches at once. Swipe (touch or mouse), Previous/Next, or Left/Right keys move one card.
// No looping, no timers. Screenshots are decorative (alt=""); the visible title and line describe them.
// Styles: the "Intro v2" block in app/globals.css (.swipe, .sc-*).

import * as React from "react";
import { ChevronLeft, ChevronRight, Hand } from "lucide-react";
import { cardLabel, swipeTarget, type IntroCard } from "@/lib/onboarding";
import { cn } from "@/lib/utils";

const FADE = { top: "fade-bottom", bottom: "fade-top", center: "fade-both" } as const;

function reducedMotion() {
  return document.documentElement.dataset.motion === "reduce" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function SwipeCards({
  label,
  cards,
  index,
  onIndex,
  hintSeen,
}: {
  /** The screen title (the carousel's name for screen readers). */
  label: string;
  cards: readonly IntroCard[];
  index: number;
  onIndex: (i: number) => void;
  /** True once the learner has moved a card in this intro visit: the swipe hint stays hidden. */
  hintSeen: boolean;
}) {
  const n = cards.length;
  const i = Math.max(0, Math.min(n - 1, index));
  const track = React.useRef<HTMLDivElement>(null);
  const area = React.useRef<HTMLElement>(null);
  // Announced only when the card changes (empty on arrival).
  const [status, setStatus] = React.useState("");

  const place = React.useCallback((k: number, dx = 0) => {
    const t = track.current;
    if (t) t.style.transform = dx ? `translateX(calc(${-k * 100}% + ${dx}px))` : `translateX(${-k * 100}%)`;
  }, []);

  React.useLayoutEffect(() => place(i), [i, place]);

  const go = (k: number) => {
    if (k < 0 || k >= n || k === i) return;
    setStatus(cardLabel(k, n));
    onIndex(k);
  };

  // Swipe: pointer events on the whole card area (text and picture), ignoring presses on buttons.
  const drag = React.useRef<{ id: number; x0: number; y0: number; dx: number; horiz: boolean | null } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as Element).closest("button")) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    drag.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, horiz: null };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    d.dx = e.clientX - d.x0;
    const dy = e.clientY - d.y0;
    if (d.horiz === null && (Math.abs(d.dx) > 8 || Math.abs(dy) > 8)) {
      d.horiz = Math.abs(d.dx) > Math.abs(dy);
      if (d.horiz) area.current?.setPointerCapture(e.pointerId);
    }
    if (d.horiz && !reducedMotion()) {
      track.current?.classList.add("dragging");
      place(i, d.dx);
    }
  };
  const onPointerEnd = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    track.current?.classList.remove("dragging");
    const k = d.horiz ? swipeTarget(i, n, d.dx, area.current?.clientWidth ?? 375) : i;
    place(k);
    go(k);
  };

  return (
    <section
      ref={area}
      className="swipe"
      aria-roledescription="carousel"
      aria-label={label}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          go(i - 1);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          go(i + 1);
        }
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
    >
      {/* Every card's text in one grid cell: the block is as tall as the longest, so nothing jumps. */}
      <div className="sc-texts">
        {cards.map((c, k) => (
          <div key={k} role="group" aria-roledescription="card" aria-label={cardLabel(k, n)} className={cn("sc-text", k === i && "on")} inert={k !== i}>
            <h2 className="sc-title">{c.title}</h2>
            <p className="sc-line">{c.line}</p>
          </div>
        ))}
      </div>
      <div className="sc-viewport" aria-hidden="true">
        <div ref={track} className="sc-track">
          {cards.map((c, k) => (
            <div key={k} className="sc-slide">
              <div className={cn("sc-device", FADE[c.anchor])}>
                <div className="sc-shot">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className={`a-${c.anchor}`} src={c.src} width={750} height={880} alt="" draggable={false} loading={k === 0 ? "eager" : "lazy"} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="sc-controls">
        <button type="button" className="sc-arrow" aria-label="Previous card" aria-disabled={i === 0} onClick={() => go(i - 1)}>
          <ChevronLeft aria-hidden="true" className="size-6" />
        </button>
        <div className="sc-mid">
          <p className="sc-dots">
            <span className="sr-only" aria-live="polite">
              {status}
            </span>
            <span aria-hidden="true" className="sc-dotrow">
              {cards.map((_, k) => (
                <i key={k} className={cn("sc-dot", k === i && "on")} />
              ))}
            </span>
          </p>
          <p className={cn("sc-hint", hintSeen && "gone")}>
            <Hand aria-hidden="true" className="size-4" />
            Swipe to see more
          </p>
        </div>
        <button type="button" className="sc-arrow" aria-label="Next card" aria-disabled={i === n - 1} onClick={() => go(i + 1)}>
          <ChevronRight aria-hidden="true" className="size-6" />
        </button>
      </div>
    </section>
  );
}
