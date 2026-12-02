"use client";

import * as React from "react";
import { ArrowLeft, ArrowRight, Check, FastForward, Send, Wrench } from "lucide-react";
import type { CompareData, ComparePair } from "@/lib/widgets";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { WidgetFrame } from "./widget-frame";

/*
 * Next-Word Compare: canned prompts and answers from the lesson file. No live AI.
 *   pick   = tap the prompt you think works better; both answers type out; then the reveal.
 *   vote   = read two answers to one prompt, tap the better one, see (made-up) votes.
 *   single = send one prompt, see the answer and the reveal, then "Fix it" with a better prompt.
 */

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Types text out word by word (instantly with reduced motion, or when `skip` is set). */
function TypedText({ text, skip, onDone }: { text: string; skip: boolean; onDone: () => void }) {
  const parts = React.useMemo(() => text.split(/(\s+)/), [text]);
  const [n, setN] = React.useState(() => (prefersReducedMotion() ? parts.length : 0));
  const shown = skip ? parts.length : n;
  const done = shown >= parts.length;
  const doneRef = React.useRef(onDone);
  React.useEffect(() => {
    doneRef.current = onDone;
  });
  React.useEffect(() => {
    if (done) {
      doneRef.current();
      return;
    }
    const t = window.setTimeout(() => setN((x) => x + 2), 70);
    return () => window.clearTimeout(t);
  }, [done, n]);
  return (
    <>
      <span aria-hidden={!done} className="whitespace-pre-line">
        {parts.slice(0, shown).join("")}
      </span>
      {!done && <span aria-hidden="true" className="ml-0.5 inline-block h-4 w-2 animate-pulse bg-foreground align-middle" />}
      {done && <span className="sr-only" aria-live="polite">Answer finished.</span>}
    </>
  );
}

function Bubble({ who, children, className }: { who: "you" | "ai"; children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "max-w-[92%] rounded-lg px-3 py-2",
        who === "you" ? "ml-auto rounded-br-sm bg-primary text-primary-foreground" : "rounded-bl-sm border bg-card",
        className
      )}
    >
      <span className="sr-only">{who === "you" ? "Your prompt: " : "AI answer: "}</span>
      {children}
    </div>
  );
}

function Nav({ i, total, setI, ready }: { i: number; total: number; setI: (n: number) => void; ready: boolean }) {
  if (total < 2) return null;
  return (
    <div className="mt-4 flex flex-wrap justify-between gap-2">
      <Button type="button" variant="outline" disabled={i === 0} onClick={() => setI(i - 1)}>
        <ArrowLeft aria-hidden="true" /> Back
      </Button>
      <Button type="button" variant={ready ? "default" : "outline"} disabled={i === total - 1} onClick={() => setI(i + 1)}>
        Next <ArrowRight aria-hidden="true" />
      </Button>
    </div>
  );
}

// ------------------------------------------------------------------ pick
function PickPair({ pair, choice, onChoose }: { pair: ComparePair; choice: "a" | "b" | undefined; onChoose: (s: "a" | "b") => void }) {
  const [skip, setSkip] = React.useState(false);
  const [doneA, setDoneA] = React.useState(false);
  const [doneB, setDoneB] = React.useState(false);
  const typing = choice !== undefined && !(doneA && doneB);
  const sides = ["a", "b"] as const;
  return (
    <div>
      {pair.prompt && <p className="mb-3 font-semibold">{pair.prompt}</p>}
      <div role="group" aria-label="Pick the prompt you think works better" className="grid gap-3 sm:grid-cols-2">
        {sides.map((s) => {
          const side = pair[s];
          const picked = choice === s;
          const isBetter = pair.better === s;
          return (
            <div key={s} className={cn("flex flex-col gap-2 rounded-md border-2 bg-card p-3", choice && (isBetter ? "border-success" : "border-transparent"))}>
              <button
                type="button"
                aria-pressed={picked}
                onClick={() => onChoose(s)}
                className={cn(
                  "min-h-11 rounded-md border-2 p-3 text-left transition-colors hover:bg-muted",
                  picked ? "border-primary bg-secondary" : "border-input bg-card"
                )}
              >
                <span className="block text-sm font-bold text-muted-foreground">
                  {side.label}
                  {picked && " · your pick"}
                </span>
                <span className="mt-1 block">&ldquo;{side.text}&rdquo;</span>
              </button>
              {choice && (
                <Bubble who="ai">
                  <TypedText text={side.answer} skip={skip} onDone={() => (s === "a" ? setDoneA(true) : setDoneB(true))} />
                </Bubble>
              )}
            </div>
          );
        })}
      </div>
      {typing && (
        <Button type="button" variant="ghost" size="sm" className="mt-2" onClick={() => setSkip(true)}>
          <FastForward aria-hidden="true" /> Show both answers now
        </Button>
      )}
      {choice && !typing && (
        <div aria-live="polite" className={cn("mt-3 rounded-md p-3", choice === pair.better ? "bg-success-soft" : "bg-card")}>
          <p className="font-bold">
            {choice === pair.better ? (
              <span className="flex items-center gap-1 text-success">
                <Check aria-hidden="true" className="size-5" /> Good pick: {pair[pair.better as "a" | "b"].label} works better.
              </span>
            ) : (
              <span className="text-retry">{pair[pair.better as "a" | "b"].label} works better. Here&apos;s why.</span>
            )}
          </p>
          <p className="mt-1">{pair.reveal}</p>
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ vote
function VotePair({ pair, choice, onChoose }: { pair: ComparePair; choice: "a" | "b" | undefined; onChoose: (s: "a" | "b") => void }) {
  const sides = ["a", "b"] as const;
  return (
    <div>
      {pair.prompt && (
        <div className="mb-3">
          <p className="text-sm font-semibold text-muted-foreground">The prompt</p>
          <Bubble who="you" className="ml-0 mt-1 max-w-full">{pair.prompt}</Bubble>
        </div>
      )}
      <div role="group" aria-label="Tap the answer you think is better" className="grid gap-3 sm:grid-cols-2">
        {sides.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={choice === s}
            onClick={() => onChoose(s)}
            className={cn(
              "flex min-h-11 flex-col rounded-md border-2 bg-card p-3 text-left transition-colors hover:bg-muted",
              choice === s ? "border-primary" : "border-input"
            )}
          >
            <span className="text-sm font-bold text-muted-foreground">
              {pair[s].label}
              {choice === s && " · your vote"}
            </span>
            <span className="mt-1 whitespace-pre-line">{pair[s].answer}</span>
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {choice && pair.votes && (
          <div className="mt-3 rounded-md bg-card p-3">
            <p className="text-sm font-semibold">How other people voted (made-up example votes)</p>
            <ul className="mt-2 grid gap-1.5">
              {sides.map((s) => (
                <li key={s} className="grid grid-cols-[5.5rem_1fr_3rem] items-center gap-2 text-sm">
                  <span className="truncate font-semibold">{pair[s].label}</span>
                  <span aria-hidden="true" className="relative h-5 overflow-hidden rounded-sm bg-muted">
                    <span className="block h-full rounded-sm bg-primary transition-[width] duration-500" style={{ width: `${pair.votes![s]}%` }} />
                    {choice === s && <span className="absolute inset-y-0 right-1 flex items-center text-xs font-bold">you</span>}
                  </span>
                  <span className="text-right font-semibold tabular-nums">{pair.votes![s]}%</span>
                </li>
              ))}
            </ul>
            <p className="mt-3">{pair.reveal}</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ single
function Single({ data }: { data: CompareData }) {
  const [sent, setSent] = React.useState(false);
  const [done, setDone] = React.useState(false);
  const [fixed, setFixed] = React.useState(false);
  const [fixDone, setFixDone] = React.useState(false);
  const [skip, setSkip] = React.useState(false);
  const typing = (sent && !done) || (fixed && !fixDone);
  return (
    <div className="grid gap-3">
      {data.note && <p className="rounded-sm bg-card p-2 text-sm font-semibold">{data.note}</p>}
      {!sent ? (
        <Button type="button" onClick={() => setSent(true)} className="h-auto justify-start self-end py-2 text-left sm:max-w-[80%] sm:justify-self-end">
          <Send aria-hidden="true" /> &ldquo;{data.text}&rdquo;
        </Button>
      ) : (
        <Bubble who="you">{data.text}</Bubble>
      )}
      {sent && (
        <Bubble who="ai">
          <TypedText text={data.answer} skip={skip} onDone={() => setDone(true)} />
        </Bubble>
      )}
      {done && data.reveal && (
        <p aria-live="polite" className="rounded-md border-[1.5px] border-retry bg-retry-soft p-3">
          {data.reveal}
        </p>
      )}
      {done && data.fix && !fixed && (
        <div className="grid gap-2">
          <p className="text-sm">A clearer prompt is ready:</p>
          <Bubble who="you" className="ml-0 border-2 border-dashed border-primary bg-card text-foreground">
            {data.fix.text}
          </Bubble>
          <Button type="button" variant="progress" className="justify-self-start" onClick={() => {
              setSkip(false);
              setFixed(true);
            }}>
            <Wrench aria-hidden="true" /> {data.fix.button}
          </Button>
        </div>
      )}
      {fixed && data.fix && (
        <>
          <Bubble who="you">{data.fix.text}</Bubble>
          <Bubble who="ai" className="border-2 border-success">
            <TypedText text={data.fix.answer} skip={skip} onDone={() => setFixDone(true)} />
          </Bubble>
          {fixDone && data.fix.reveal && <p className="rounded-md bg-success-soft p-3">{data.fix.reveal}</p>}
        </>
      )}
      {typing && (
        <Button type="button" variant="ghost" size="sm" className="justify-self-start" onClick={() => setSkip(true)}>
          <FastForward aria-hidden="true" /> Show the whole answer
        </Button>
      )}
    </div>
  );
}

function Pairs({ data }: { data: CompareData }) {
  const [i, setI] = React.useState(0);
  const [choices, setChoices] = React.useState<Record<string, "a" | "b">>({});
  const pair = data.pairs[i];
  const allDone = data.pairs.every((p) => choices[p.id]);
  const choose = (s: "a" | "b") => setChoices((c) => ({ ...c, [pair.id]: s }));
  return (
    <div>
      {data.pairs.length > 1 && (
        <p className="mb-2 text-sm font-semibold text-muted-foreground">
          {data.mode === "vote" ? "Round" : "Pair"} {i + 1} of {data.pairs.length}
        </p>
      )}
      {data.mode === "vote" ? (
        <VotePair key={pair.id} pair={pair} choice={choices[pair.id]} onChoose={choose} />
      ) : (
        <PickPair key={pair.id} pair={pair} choice={choices[pair.id]} onChoose={choose} />
      )}
      <Nav i={i} total={data.pairs.length} setI={setI} ready={!!choices[pair.id]} />
      {allDone && data.after && <p className="mt-4 rounded-md border-2 border-gold bg-progress-soft p-3 font-semibold">{data.after}</p>}
    </div>
  );
}

export function NextWordCompare({ data }: { data: CompareData }) {
  const [nonce, setNonce] = React.useState(0);
  return (
    <WidgetFrame
      id={data.id}
      title={data.title || (data.place === "try" ? "Try it" : "Break it")}
      prompt={data.prompt}
      place={data.place}
      onReset={() => setNonce((n) => n + 1)}
    >
      {data.mode === "single" ? <Single key={nonce} data={data} /> : <Pairs key={nonce} data={data} />}
      {data.mode === "single" && data.after && <p className="mt-4 font-semibold">{data.after}</p>}
    </WidgetFrame>
  );
}
