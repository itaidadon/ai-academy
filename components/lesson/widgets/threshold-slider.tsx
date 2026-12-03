"use client";

import * as React from "react";
import { Lock, Minus, Plus, Lightbulb, LightbulbOff, TriangleAlert } from "lucide-react";
import type { ThresholdData, TSItem } from "@/lib/widgets";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { WidgetFrame } from "./widget-frame";
import { NightRoom, hourOf } from "./night-room";

type Outcome = "correct" | "falseAlarm" | "miss";

function classify(item: TSItem, line: number, flag: ThresholdData["flag"]) {
  const flagged = flag === "above" ? item.score >= line : item.score < line;
  const outcome: Outcome = flagged === item.positive ? "correct" : flagged ? "falseAlarm" : "miss";
  return { flagged, outcome };
}

/**
 * A count under the slider. Counts are neutral; mistake counts use a gold warning style with an icon (Itai,
 * Dec 2 2:26pm and 4:59pm), so green and purple only ever mean "real" and "scam" in this widget.
 */
function Counter({ label, value, tone }: { label: string; value: string | number; tone: "warn" | "plain" }) {
  return (
    <div
      className={cn(
        "rounded-md border-2 bg-card p-2 text-center sm:p-3",
        tone === "warn" && "border-gold bg-progress-soft"
      )}
    >
      <div className={cn("flex items-center justify-center gap-1 text-2xl font-extrabold tabular-nums", tone === "warn" && "text-gold")}>
        {tone === "warn" && <TriangleAlert aria-hidden="true" className="size-5 shrink-0" />}
        {value}
      </div>
      <div className="text-xs leading-tight sm:text-sm">{label}</div>
    </div>
  );
}

/** A mistake mark in the message list: the same neutral gold warning as the counters (Itai, Dec 2 4:59pm). */
function MistakeTag({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-pill border border-gold bg-progress-soft px-2 font-semibold text-gold">
      <TriangleAlert aria-hidden="true" className="size-3.5 shrink-0" />
      {children}
    </span>
  );
}

export function ThresholdSlider({ data }: { data: ThresholdData }) {
  const [line, setLine] = React.useState(data.start);
  // scene: room (lesson 1.8): the room's clock, shown as a "now" marker on the chart (null = no marker).
  const [nowH, setNowH] = React.useState<number | null>(null);
  const sliderId = `${data.id}-slider`;
  const w = data.words;
  const clamp = (v: number) => Math.min(data.max, Math.max(data.min, Math.round(v / data.step) * data.step));
  const pct = (v: number) => ((v - data.min) / (data.max - data.min)) * 100;

  const rows = data.items.map((it) => ({ it, ...classify(it, line, data.flag) }));
  const sum = (f: (r: (typeof rows)[number]) => boolean) => rows.filter(f).reduce((s, r) => s + r.it.count, 0);
  const total = sum(() => true);
  const correct = sum((r) => r.outcome === "correct");
  const falseAlarms = sum((r) => r.outcome === "falseAlarm");
  const misses = sum((r) => r.outcome === "miss");
  const flaggedCount = sum((r) => r.flagged);
  const accuracy = total ? Math.round((correct / total) * 1000) / 10 : 0;
  const lineText = `${w.line} ${line}`;
  const faWord = falseAlarms === 1 ? w.falseAlarmOne : w.falseAlarm;
  const missWord = misses === 1 ? w.missOne : w.miss;

  return (
    <WidgetFrame id={data.id} title={data.title || (data.place === "try" ? "Try it" : "Break it")} prompt={data.prompt} place={data.place} onReset={() => setLine(data.start)}>
      {data.banner && (
        <p className="mb-4 rounded-md bg-card p-3 text-center font-display text-xl font-extrabold">
          {data.banner.replace("{accuracy}", `${accuracy}%`)}
        </p>
      )}

      {data.scene === "room" && <NightRoom data={data} line={line} onTime={setNowH} />}

      {/* The slider (or, when locked, a fixed line the learner can't move) */}
      <div className="rounded-md bg-card p-3 sm:p-4">
        {data.locked ? (
          <>
            <p id={sliderId} className="flex flex-wrap items-center gap-x-2 font-semibold">
              <Lock aria-hidden="true" className="size-4" />
              {w.line}: <span className="tabular-nums text-brand-ink">{line}</span>
              <span className="rounded-pill bg-muted px-2 text-xs font-semibold">fixed</span>
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {data.lockedNote || "This line is fixed. You can't move it here: just look at what it does."}
            </p>
            {data.view === "messages" && <ScoreStrip data={data} line={line} pct={pct} />}
          </>
        ) : (
          <>
            <label htmlFor={sliderId} className="block font-semibold">
              {w.line}: <span className="tabular-nums text-brand-ink">{line}</span>
            </label>
            {data.view === "messages" && <ScoreStrip data={data} line={line} pct={pct} />}
            <div className="mt-2 flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" className="size-11 shrink-0 p-0" aria-label={`Lower the line (now ${line})`} onClick={() => setLine((v) => clamp(v - data.step * 5))}>
                <Minus aria-hidden="true" />
              </Button>
              <input
                id={sliderId}
                type="range"
                min={data.min}
                max={data.max}
                step={data.step}
                value={line}
                aria-valuetext={`${lineText}. ${correct} correct, ${falseAlarms} ${faWord.toLowerCase()}, ${misses} ${missWord.toLowerCase()}.`}
                onChange={(e) => setLine(Number(e.target.value))}
                className="h-11 w-full cursor-pointer accent-[var(--primary)]"
              />
              <Button type="button" variant="outline" size="sm" className="size-11 shrink-0 p-0" aria-label={`Raise the line (now ${line})`} onClick={() => setLine((v) => clamp(v + data.step * 5))}>
                <Plus aria-hidden="true" />
              </Button>
            </div>
            <div className="flex justify-between px-12 text-xs text-muted-foreground" aria-hidden="true">
              <span>{data.min}</span>
              <span>{data.max}</span>
            </div>
          </>
        )}
      </div>

      {/* Live counters */}
      <div aria-live="polite" aria-atomic="true" className={cn("mt-4 grid grid-cols-2 gap-2 sm:gap-3", data.showAccuracy ? "sm:grid-cols-4" : "sm:grid-cols-3")}>
        <Counter label="Correct" value={correct} tone="plain" />
        <Counter label={faWord} value={falseAlarms} tone={falseAlarms ? "warn" : "plain"} />
        <Counter label={missWord} value={misses} tone={misses ? "warn" : "plain"} />
        {data.showAccuracy && <Counter label={`Accuracy (${correct} of ${total})`} value={`${accuracy}%`} tone="plain" />}
      </div>

      {data.view === "messages" ? (
        <MessageColumns data={data} rows={rows} flaggedCount={flaggedCount} total={total} />
      ) : (
        <Timeline data={data} rows={rows} line={line} pct={pct} nowH={nowH} />
      )}
    </WidgetFrame>
  );
}

/** Dots for every item along the score scale, with the line drawn across. Decorative: the lists below say the same in words. */
/** Column header over the message lists (Itai asked for "e-Mail subject"; the cards are full messages and texts). */
const MESSAGE_COLUMN = "Message";

/** One colour per kind, everywhere in this widget: real = success green, scam = retry purple. */
const KIND = {
  real: { dot: "bg-success", tag: "bg-success-soft text-success" },
  scam: { dot: "bg-retry", tag: "bg-retry-soft text-retry" },
} as const;

const DOT = 12; // px
const LANE = 14; // px between stacked rows of dots

/**
 * The messages on a line by score. Dots that would touch are stacked in rows (lowest free row first),
 * so every dot stays distinct even at 375px.
 */
function ScoreStrip({ data, line, pct }: { data: ThresholdData; line: number; pct: (v: number) => number }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [width, setWidth] = React.useState(0);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  // Lanes: in score order, each dot goes in the first row whose last dot is at least a dot and a gap away.
  const lanes: number[] = [];
  const laneOf = new Map<string, number>();
  if (width) {
    for (const it of [...data.items].sort((a, b) => a.score - b.score)) {
      const x = (pct(it.score) / 100) * width;
      let l = lanes.findIndex((lastX) => x - lastX >= DOT + 2);
      if (l < 0) {
        l = lanes.length;
        lanes.push(x);
      } else lanes[l] = x;
      laneOf.set(it.id, l);
    }
  }
  const rowsUsed = Math.max(1, lanes.length);
  const height = Math.max(32, rowsUsed * LANE + 10);
  return (
    <>
    {/* Legend for the dots (the lists below say each message's kind in words too). */}
    <p className="mx-12 mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] font-semibold">
      <span className="flex items-center gap-1.5">
        <span aria-hidden="true" className={cn("inline-block size-3 rounded-full", KIND.real.dot)} /> {data.words.negative} message
      </span>
      <span className="flex items-center gap-1.5">
        <span aria-hidden="true" className={cn("inline-block size-3 rounded-full", KIND.scam.dot)} /> {data.words.positive}
      </span>
    </p>
    <div ref={ref} aria-hidden="true" data-score-strip className="relative mx-12 mt-2 rounded-[16px] bg-muted" style={{ height }}>
      {data.items.map((it) => {
        const l = laneOf.get(it.id) ?? 0;
        // Rows are centred as a block in the strip.
        const top = height / 2 + (l - (rowsUsed - 1) / 2) * LANE;
        return (
          <span
            key={it.id}
            data-dot
            className={cn("absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card", it.positive ? KIND.scam.dot : KIND.real.dot)}
            style={{ left: `${pct(it.score)}%`, top }}
          />
        );
      })}
      <span className="absolute -top-1 w-1 -translate-x-1/2 rounded-pill bg-foreground" style={{ left: `${Math.min(100, Math.max(0, pct(line)))}%`, height: height + 8 }} />
    </div>
    </>
  );
}

type Row = { it: TSItem; flagged: boolean; outcome: Outcome };

function ItemRow({ r, data }: { r: Row; data: ThresholdData }) {
  const w = data.words;
  const wrong = r.outcome !== "correct";
  return (
    <tr className="align-top">
      <td className={cn("rounded-l-md border-y-2 border-l-2 bg-card p-2 text-sm", wrong ? "border-gold" : "border-transparent")}>
        <div className="flex items-start gap-2">
          {r.it.emoji && <span aria-hidden="true">{r.it.emoji}</span>}
          <span className="flex-1">
            {r.it.text}
            {r.it.count > 1 && <strong className="ml-1">×{r.it.count}</strong>}
          </span>
        </div>
        <div className="mt-1 flex flex-wrap gap-1 text-xs">
          <span className={cn("rounded-pill px-2 font-semibold", r.it.positive ? KIND.scam.tag : KIND.real.tag)}>{r.it.positive ? w.positive : w.negative}</span>
          {r.outcome === "falseAlarm" && <MistakeTag>False alarm</MistakeTag>}
          {r.outcome === "miss" && <MistakeTag>Missed</MistakeTag>}
        </div>
      </td>
      <td className={cn("rounded-r-md border-y-2 border-r-2 bg-card p-2 text-right text-sm", wrong ? "border-gold" : "border-transparent")}>
        <span className="inline-block rounded-pill bg-muted px-2 font-semibold tabular-nums">{r.it.score}</span>
      </td>
    </tr>
  );
}

function MessageColumns({ data, rows, flaggedCount, total }: { data: ThresholdData; rows: Row[]; flaggedCount: number; total: number }) {
  const sorted = [...rows].sort((a, b) => b.it.score - a.it.score);
  const flagged = sorted.filter((r) => r.flagged);
  const passed = sorted.filter((r) => !r.flagged);
  const col = (title: string, list: Row[], n: number) => (
    <div className="rounded-md bg-card/60 p-2 sm:p-3">
      <h3 className="font-bold">
        {title} <span className="font-normal text-muted-foreground">({n})</span>
      </h3>
      {list.length ? (
        // A real table, so screen readers pair each spam score with its message.
        <table className="mt-2 w-full border-separate border-spacing-y-2">
          <caption className="sr-only">{title}</caption>
          <thead>
            <tr className="text-left text-[13px] text-muted-foreground">
              <th scope="col" className="px-2 font-semibold">{MESSAGE_COLUMN}</th>
              <th scope="col" className="px-2 text-right font-semibold">{data.words.score}</th>
            </tr>
          </thead>
          <tbody>
            {list.map((r) => (
              <ItemRow key={r.it.id} r={r} data={data} />
            ))}
          </tbody>
        </table>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">Nothing here.</p>
      )}
    </div>
  );
  return (
    <div className="mt-4 grid gap-3 sm:grid-cols-2">
      {col(data.words.notFlagged, passed, total - flaggedCount)}
      {col(data.words.flagged, flagged, flaggedCount)}
    </div>
  );
}

/** Sensor timeline: readings over time as a line chart, the decision line across it, and what the device did. */
function Timeline({ data, rows, line, pct, nowH = null }: { data: ThresholdData; rows: Row[]; line: number; pct: (v: number) => number; nowH?: number | null }) {
  // Draw the chart at its real on-screen width, so text is real-size (13px) on a phone too.
  const boxRef = React.useRef<HTMLDivElement>(null);
  const [W, setW] = React.useState(600);
  React.useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(260, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const H = W < 480 ? 180 : 220;
  const FS = 13;
  const pad = { l: 34, r: 12, t: 14, b: 28 };
  const n = rows.length;
  const x = (i: number) => pad.l + (n > 1 ? (i / (n - 1)) * (W - pad.l - pad.r) : (W - pad.l - pad.r) / 2);
  const y = (v: number) => pad.t + (1 - pct(v) / 100) * (H - pad.t - pad.b);
  const points = rows.map((r, i) => `${x(i)},${y(r.it.score)}`).join(" ");
  const slot = n > 1 ? (W - pad.l - pad.r) / (n - 1) : 40;
  const events = rows.filter((r) => r.it.note);
  const w = data.words;
  const summary = `${w.score} over time. ${rows.filter((r) => r.flagged).length} of ${n} times ${w.flagged.toLowerCase()}. ${rows.filter((r) => r.outcome !== "correct").length} wrong.`;
  const labelEvery = Math.max(1, Math.ceil(n / Math.max(2, Math.floor((W - 44) / 52))));

  return (
    <div className="mt-4 rounded-md bg-card p-2 sm:p-4">
      <div ref={boxRef}>
      <svg viewBox={`0 0 ${W} ${H + 26}`} role="img" aria-label={summary} width={W} height={H + 26} className="block h-auto max-w-full">
        {/* light-on strip */}
        {rows.map((r, i) => (
          <rect
            key={`s${r.it.id}`}
            x={x(i) - slot / 2}
            y={H}
            width={slot}
            height={18}
            fill={r.flagged ? "#f6c25c" : "#2c365e"}
            stroke={r.outcome === "correct" ? "none" : "#c0392b"}
            strokeWidth={r.outcome === "correct" ? 0 : 3}
          />
        ))}
        {/* axes */}
        <line x1={pad.l} x2={W - pad.r} y1={H - pad.b} y2={H - pad.b} stroke="currentColor" opacity={0.3} />
        {[data.min, (data.min + data.max) / 2, data.max].map((v) => (
          <text key={v} x={pad.l - 6} y={y(v) + 4} fontSize={FS} textAnchor="end" fill="currentColor" opacity={0.7}>
            {v}
          </text>
        ))}
        {rows.map((r, i) =>
          i % labelEvery === 0 && r.it.time ? (
            <text key={`t${r.it.id}`} x={x(i)} y={H - pad.b + 16} fontSize={FS} textAnchor="middle" fill="currentColor" opacity={0.7}>
              {r.it.time}
            </text>
          ) : null
        )}
        {/* threshold line */}
        <line x1={pad.l} x2={W - pad.r} y1={y(Math.min(data.max, Math.max(data.min, line)))} y2={y(Math.min(data.max, Math.max(data.min, line)))} stroke="currentColor" strokeWidth={2} strokeDasharray="6 4" />
        {/* the room's clock (scene: room): a gold "now" marker between points; hidden from 10pm to 12am (it wraps) */}
        {nowH !== null && (() => {
          const hs = rows.map((r) => hourOf(r.it.time));
          let f: number | null = null;
          for (let i = 0; i < hs.length - 1; i++) if (nowH >= hs[i] && nowH <= hs[i + 1]) f = i + (nowH - hs[i]) / (hs[i + 1] - hs[i] || 1);
          return f === null ? null : <line data-now-marker x1={x(f)} x2={x(f)} y1={pad.t - 4} y2={H - pad.b} stroke="var(--gold)" strokeWidth={3} />;
        })()}
        {/* readings */}
        <polyline points={points} fill="none" stroke="var(--primary)" strokeWidth={2.5} />
        {rows.map((r, i) => (
          <circle key={`c${r.it.id}`} cx={x(i)} cy={y(r.it.score)} r={r.it.note ? 6 : 3.5} fill={r.outcome === "correct" ? "var(--primary)" : "#c0392b"} stroke="var(--card)" strokeWidth={1.5} />
        ))}
        {rows.map((r, i) =>
          r.it.note ? (
            <text key={`n${r.it.id}`} x={x(i)} y={y(r.it.score) - 10} fontSize={FS} fontWeight={700} textAnchor="middle" fill="currentColor">
              {events.indexOf(r) + 1}
            </text>
          ) : null
        )}
      </svg>
      </div>
      <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <span aria-hidden="true" className="inline-block h-3 w-5 rounded-sm bg-[#f6c25c]" /> {w.flagged}
        </span>
        <span className="flex items-center gap-1">
          <span aria-hidden="true" className="inline-block h-3 w-5 rounded-sm bg-[#2c365e]" /> {w.notFlagged}
        </span>
        <span className="flex items-center gap-1">
          <span aria-hidden="true" className="inline-block h-3 w-5 rounded-sm border-[3px] border-[#c0392b]" /> Wrong
        </span>
        <span>Dashed line = your setting</span>
      </p>
      {events.length > 0 && (
        <ol className="mt-3 grid gap-2 text-sm">
          {events.map((r, i) => (
            <li key={r.it.id} className={cn("flex items-start gap-2 rounded-md border-2 p-2", r.outcome === "correct" ? "border-transparent bg-muted" : "border-gold bg-progress-soft")}>
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-foreground text-xs font-bold text-background">{i + 1}</span>
              <span className="flex-1">
                {r.it.time && <strong>{r.it.time}: </strong>}
                {r.it.note} ({w.score.toLowerCase()} {r.it.score})
                <span className="mt-0.5 flex items-center gap-1 font-semibold">
                  {r.flagged ? <Lightbulb aria-hidden="true" className="size-4" /> : <LightbulbOff aria-hidden="true" className="size-4" />}
                  {r.flagged ? w.flagged : w.notFlagged}
                  {r.outcome === "falseAlarm" && ` — ${w.falseAlarmOne.toLowerCase()}`}
                  {r.outcome === "miss" && ` — ${w.missOne.toLowerCase()}`}
                </span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
