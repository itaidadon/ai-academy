"use client";

import * as React from "react";
import { FastForward, Pause, Play, RotateCcw } from "lucide-react";
import type { ThresholdData } from "@/lib/widgets";
import { Button } from "@/components/ui/button";
import { prefersLessMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

/*
 * The night-light room (lesson 1.8, Itai approved Dec 3 12:50pm). The Designer's scene (24 layers, driven by
 * id) plays one day, 6am to 6am. The lamp follows the learner's line: on when the reading is below it.
 * At each event (an item with a note) it holds for 3 seconds with a card: what happened, what the lamp did,
 * and whether that was right. Motion numbers follow the Designer's prototype (preview.html, render()).
 * Reduced motion: no sweeps or fades; it steps through the day (1.4s a step, 3s on event steps).
 */

const EVENT_LAYERS: Record<string, string> = { "1pm": "person-lean", "2pm": "dog-nap", "2am": "person-phone" };
const EVENT_WINDOWS: Record<string, [number, number]> = { "1pm": [12.5, 13.5], "2pm": [13.6, 15.25], "2am": [1.35, 2.65] };
const SKY: [number, number[]][] = [[0, [1, 0, 0, 0]], [5, [1, 0, 0, 0]], [6, [0, 1, 0, 0]], [7, [0, 1, 0, 0]], [8, [0, 0, 1, 0]], [16.5, [0, 0, 1, 0]], [18, [0, 0, 0, 1]], [19.5, [0, 0, 0, 1]], [21, [1, 0, 0, 0]], [24, [1, 0, 0, 0]]];
const STEPS = [6, 8, 10, 12, 13, 14, 16, 18, 20, 22, 24, 26, 28, 30];
const DAY_S = 14; // seconds for one day at normal pace
const HOLD_MS = 3000;
const STEP_MS = 1400;

export const hourOf = (t: string): number => {
  const m = t.match(/^(\d{1,2})(am|pm)$/);
  if (!m) return 0;
  const n = Number(m[1]) % 12;
  return m[2] === "pm" ? n + 12 : n;
};
const mod = (h: number) => ((h % 24) + 24) % 24;
const label = (h: number) => {
  const x = mod(h);
  const H = Math.floor(x);
  const m = Math.floor(((x - H) * 60) / 15) * 15;
  return `${H % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""}${H < 12 ? "am" : "pm"}`;
};
const lerpK = (h: number) => {
  for (let i = 0; i < SKY.length - 1; i++) {
    const [a, va] = SKY[i];
    const [b, vb] = SKY[i + 1];
    if (h >= a && h <= b) return va.map((x, j) => x + (vb[j] - x) * ((h - a) / (b - a)));
  }
  return SKY[0][1];
};
const win = (h: number, a: number, b: number, f = 0.15) => {
  const x = mod(h);
  if (x < a - f || x > b + f) return 0;
  if (x < a) return (x - (a - f)) / f;
  if (x > b) return (b + f - x) / f;
  return 1;
};
const arc = (t: number) => [22 + 120 * t, 140 - Math.sin(Math.PI * t) * 92];

type Row = { h: number; v: number; positive: boolean; note: string; time: string };

/** The reading at hour h: straight lines between the chart's points (wrapping 10pm -> 12am). */
export function readingAt(rows: Row[], h: number): number {
  const x = mod(h);
  for (let i = 0; i < rows.length; i++) {
    const a = rows[i];
    const b = rows[i + 1] ?? { h: 24, v: rows[0].v };
    if (x >= a.h && x <= b.h) return a.v + ((b.v - a.v) * (x - a.h)) / (b.h - a.h || 1);
  }
  return rows[0].v;
}
const nearest = (rows: Row[], h: number) => {
  const x = mod(h);
  let best = rows[0];
  let d = 99;
  for (const r of rows) {
    const dd = Math.min(Math.abs(x - r.h), 24 - Math.abs(x - r.h));
    if (dd < d) {
      d = dd;
      best = r;
    }
  }
  return best;
};

type Hold = { row: Row; until: number; text: string };

export function NightRoom({ data, line, onTime }: { data: ThresholdData; line: number; onTime: (h: number | null) => void }) {
  const rows: Row[] = React.useMemo(
    () => data.items.map((it) => ({ h: hourOf(it.time), v: it.score, positive: it.positive, note: it.note, time: it.time })).sort((a, b) => a.h - b.h),
    [data.items]
  );
  const events = React.useMemo(() => rows.filter((r) => r.note).map((r) => ({ row: r, at: r.h < 6 ? r.h + 24 : r.h })), [rows]);
  const svgRef = React.useRef<HTMLDivElement>(null);
  const layers = React.useRef<Record<string, SVGGElement>>({});
  const [h, setH] = React.useState(6);
  const [playing, setPlaying] = React.useState(false);
  const [hold, setHold] = React.useState<Hold | null>(null);
  const [announce, setAnnounce] = React.useState("");
  const seen = React.useRef<Set<number>>(new Set());
  const state = React.useRef({ h: 6, step: 0, acc: 0, last: 0, holdLeft: 0 });
  const lineRef = React.useRef(line);
  React.useEffect(() => {
    lineRef.current = line;
  }, [line]);

  // Tests can start at a fixed hour and speed playback up.
  React.useEffect(() => {
    const w = window as unknown as { __AIA_ROOM_T?: number };
    if (Number.isFinite(w.__AIA_ROOM_T)) {
      state.current.h = Number(w.__AIA_ROOM_T);
      setH(state.current.h);
    }
  }, []);

  // Find the scene's layers once.
  React.useEffect(() => {
    const root = svgRef.current;
    if (!root) return;
    root.querySelectorAll<SVGGElement>("[data-l]").forEach((g) => (layers.current[g.dataset.l!] = g));
  }, []);

  const on = readingAt(rows, h) < line;
  const truth = nearest(rows, h).positive;

  // Draw the scene for hour h (opacity and transforms only).
  React.useLayoutEffect(() => {
    const q = layers.current;
    if (!q.room) return;
    const hh = mod(h);
    const [wn, wd, wy, wk] = lerpK(hh);
    const o = (n: string, v: number) => q[n] && (q[n].style.opacity = v.toFixed(3));
    o("sky-dawn", wd);
    o("sky-day", wy);
    o("sky-dusk", wk);
    o("stars", wn);
    const sun = q.sun?.querySelector("[data-move]");
    const moon = q.moon?.querySelector("[data-move]");
    if (hh >= 5.5 && hh <= 18.5) {
      const [x, y] = arc((hh - 6) / 12);
      sun?.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
      o("sun", 1);
    } else o("sun", 0);
    const mh = hh < 6 ? hh + 24 : hh;
    if (mh >= 17.5 && mh <= 30.5) {
      const [x, y] = arc((mh - 18) / 12);
      moon?.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
      o("moon", 1);
    } else o("moon", 0);
    o("room-dim", 0.55 * wn + 0.28 * (wd + wk));
    q["clock-hour"]?.querySelector("[data-rot]")?.setAttribute("transform", `rotate(${((hh % 12) * 30).toFixed(2)} 208 62)`);
    q["clock-minute"]?.querySelector("[data-rot]")?.setAttribute("transform", `rotate(${((hh % 1) * 360).toFixed(2)} 208 62)`);
    let shadow = 0;
    for (const [t, layer] of Object.entries(EVENT_LAYERS)) {
      const [a, b] = EVENT_WINDOWS[t];
      const v = rows.some((r) => r.time === t && r.note) ? win(hh, a, b) : 0;
      o(layer, v);
      if (t !== "2am") shadow = Math.max(shadow, v);
      else o("phone-beam", v);
    }
    o("sensor-shadow", shadow);
    o("lamp-on", on ? 1 : 0);
    o("lamp-glow", on ? 1 : 0);
    o("lamp-off", on ? 0 : 1);
  }, [h, on, rows]);

  // Keep the chart's "now" marker in step.
  React.useEffect(() => onTime(h === 6 && !playing && !hold ? null : mod(h)), [h, playing, hold, onTime]);

  const cardFor = React.useCallback(
    (r: Row) => {
      const lit = r.v < lineRef.current;
      const ok = lit === r.positive;
      const did = lit ? "The lamp turned on." : "The lamp stayed off.";
      const why = ok ? "Right." : r.positive ? "Not quite: it's dark." : "Not quite: it's daytime.";
      return `${r.time}: ${r.note}. Reading ${r.v}. ${did} ${why}`;
    },
    []
  );

  const startHold = React.useCallback(
    (r: Row) => {
      const text = cardFor(r);
      state.current.holdLeft = HOLD_MS;
      setHold({ row: r, until: HOLD_MS, text });
      setAnnounce(text);
    },
    [cardFor]
  );

  // The playback loop.
  React.useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const s = state.current;
    s.last = 0;
    const speed = Number((window as unknown as { __AIA_ROOM_SPEED?: number }).__AIA_ROOM_SPEED) || 1;
    const tick = (t: number) => {
      const dt = Math.min(0.1, (t - (s.last || t)) / 1000) * speed;
      s.last = t;
      if (s.holdLeft > 0) {
        s.holdLeft -= dt * 1000;
        if (s.holdLeft <= 0) setHold(null);
        raf = requestAnimationFrame(tick);
        return;
      }
      if (prefersLessMotion()) {
        s.acc += dt * 1000;
        if (s.acc >= STEP_MS) {
          s.acc = 0;
          s.step++;
          if (s.step >= STEPS.length) {
            setPlaying(false);
            return;
          }
          s.h = STEPS[s.step];
          setH(s.h);
          const ev = events.find((e) => e.at === s.h);
          if (ev && !seen.current.has(ev.at)) {
            seen.current.add(ev.at);
            startHold(ev.row);
          }
        }
      } else {
        const near = (e: number) => Math.min(Math.abs(mod(s.h) - e), 24 - Math.abs(mod(s.h) - e)) < 0.5;
        const slow = [...events.map((e) => mod(e.at)), 20].some(near);
        const next = s.h + dt * (24 / DAY_S) * (slow ? 0.4 : 1);
        const ev = events.find((e) => !seen.current.has(e.at) && s.h < e.at && next >= e.at);
        if (ev) {
          seen.current.add(ev.at);
          s.h = ev.at;
          setH(s.h);
          startHold(ev.row);
        } else if (next >= 30) {
          s.h = 30;
          setH(30);
          setPlaying(false);
          return;
        } else {
          s.h = next;
          setH(next);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, events, startHold]);

  const finished = h >= 30 && !playing;
  const replay = () => {
    const s = state.current;
    s.h = 6;
    s.step = 0;
    s.acc = 0;
    s.holdLeft = 0;
    seen.current = new Set();
    setHold(null);
    setAnnounce("");
    setH(6);
    setPlaying(true);
  };
  const toggle = () => {
    if (finished) return replay();
    setPlaying((p) => !p);
  };
  const playRef = React.useRef<HTMLButtonElement>(null);
  const skip = () => {
    state.current.holdLeft = 0;
    state.current.acc = STEP_MS;
    setHold(null);
    // The Skip button goes away: keep focus on the controls (Pause/Play), not the page body.
    requestAnimationFrame(() => playRef.current?.focus());
  };

  return (
    <div className="mb-4 grid gap-3 lg:grid-cols-[minmax(0,1fr)_16rem] lg:items-start">
      <div>
        <div
          ref={svgRef}
          role="img"
          aria-label="A room through one day: a window, a wall clock and a night-light on a shelf. The time, reading and lamp are written below."
          className="night-room overflow-hidden rounded-md border [&>svg]:block [&>svg]:h-auto [&>svg]:w-full"
          dangerouslySetInnerHTML={{ __html: data.sceneSvg }}
        />
        <dl className="mt-2 grid grid-cols-3 gap-2 text-center text-sm">
          <div className="rounded-md bg-card px-2 py-1">
            <dt className="text-[13px] text-muted-foreground">Time</dt>
            <dd className="font-bold tabular-nums" data-room="time">{label(h)}</dd>
          </div>
          <div className="rounded-md bg-card px-2 py-1">
            <dt className="text-[13px] text-muted-foreground">Reading</dt>
            <dd className="font-bold tabular-nums" data-room="reading">{Math.round(readingAt(rows, h))}</dd>
          </div>
          <div className="rounded-md bg-card px-2 py-1">
            <dt className="text-[13px] text-muted-foreground">Lamp</dt>
            <dd className={cn("font-bold", on === truth ? "" : "text-gold")} data-room="lamp">
              {on ? "On" : "Off"}
            </dd>
          </div>
        </dl>
        <div className="mt-2 flex flex-wrap gap-2">
          <Button ref={playRef} type="button" onClick={toggle} className="min-h-11">
            {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
            {playing ? "Pause" : finished ? "Play again" : h === 6 ? "Play the day" : "Play"}
          </Button>
          <Button type="button" variant="outline" onClick={replay} className="min-h-11">
            <RotateCcw aria-hidden="true" /> Replay
          </Button>
          {hold && (
            <Button type="button" variant="ghost" onClick={skip} className="min-h-11">
              <FastForward aria-hidden="true" /> Skip ahead
            </Button>
          )}
        </div>
      </div>
      {/* The event card: beside the scene on wide screens, below it on phones. Shown, and announced once. */}
      <div className="lg:pt-1">
        {hold ? (
          <div data-room="card" className={cn("rounded-md border-2 p-3 text-sm", hold.row.v < line === hold.row.positive ? "border-success bg-success-soft" : "border-gold bg-progress-soft")}>
            <p className="font-bold">{hold.row.time}</p>
            <p>{hold.row.note}.</p>
            <p className="mt-1">Reading {hold.row.v}. {hold.row.v < line ? "The lamp turned on." : "The lamp stayed off."}</p>
            <p className="mt-1 font-bold">{hold.row.v < line === hold.row.positive ? "Right." : hold.row.positive ? "Not quite: it's dark." : "Not quite: it's daytime."}</p>
          </div>
        ) : (
          <p className="hidden text-sm text-muted-foreground lg:block">Tricky moments pause here for a few seconds.</p>
        )}
        <p aria-live="polite" className="sr-only">
          {announce}
        </p>
      </div>
    </div>
  );
}
