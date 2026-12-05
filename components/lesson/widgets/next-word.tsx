"use client";

import * as React from "react";
import { ArrowLeft, ArrowRight, Check, Dices, MessageCircle, Plus, Undo2 } from "lucide-react";
import type { NextWordData, NWOption } from "@/lib/widgets";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { shuffledNotInOrder } from "@/lib/quiz";
import { useClientOnce } from "@/lib/use-client-once";
import { WidgetFrame } from "./widget-frame";

/** Model's pick: the top word, or (creativity on) a weighted random pick that sometimes takes a less likely word. */
function pickWord(options: NWOption[], creative: boolean, rand: () => number = Math.random) {
  const sorted = [...options].sort((a, b) => b.p - a.p);
  if (!creative) return sorted[0].word;
  const weights = sorted.map((o) => Math.pow(o.p, 1 / 1.5)); // a little flatter than the real odds
  let r = rand() * weights.reduce((s, x) => s + x, 0);
  for (let i = 0; i < sorted.length; i++) {
    r -= weights[i];
    if (r <= 0) return sorted[i].word;
  }
  return sorted[0].word;
}

/** Words joined into text, with no space before punctuation tokens: "mat. The cat", not "mat . The cat". */
export function joinWords(words: string[]): string {
  return words.reduce((out, w) => (!out ? w : /^[.,!?:;]/.test(w) ? out + w : `${out} ${w}`), "");
}

/**
 * Seedable random numbers for autoPick (tests set window.__AIA_SEED or ?seed=N for a fixed sequence).
 * mulberry32: small, fast, good enough for picking words.
 */
function makeRand(): () => number {
  let seed: number | null = null;
  if (typeof window !== "undefined") {
    const w = (window as unknown as { __AIA_SEED?: number }).__AIA_SEED;
    const q = new URLSearchParams(window.location.search).get("seed");
    seed = Number.isFinite(w) ? Number(w) : q && /^\d+$/.test(q) ? Number(q) : null;
  }
  if (seed === null) return Math.random;
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function Bars({ options, mine, model, label }: { options: NWOption[]; mine?: string; model?: string; label: string }) {
  const sorted = [...options].sort((a, b) => b.p - a.p);
  return (
    <ul aria-label={label} className="grid gap-1.5">
      {sorted.map((o) => (
        <li key={o.word} className="grid grid-cols-[minmax(4.5rem,8rem)_1fr_3.25rem] items-center gap-2 text-sm">
          <span className={cn("truncate font-semibold", o.word === model && "text-brand-ink")}>
            {o.word}
            {o.word === mine && <span className="sr-only"> (your guess)</span>}
            {o.word === model && <span className="sr-only"> (model&apos;s pick)</span>}
          </span>
          <span aria-hidden="true" className="relative h-5 overflow-hidden rounded-sm bg-muted">
            <span
              className={cn("block h-full rounded-sm transition-[width] duration-500", o.word === model ? "bg-primary" : "bg-primary/45")}
              style={{ width: `${o.p}%` }}
            />
            {o.word === mine && <span className="absolute inset-y-0 right-1 flex items-center text-xs font-bold">you</span>}
          </span>
          <span className="text-right font-semibold tabular-nums">{o.p}%</span>
        </li>
      ))}
    </ul>
  );
}

function CreativityToggle({ on, set }: { on: boolean; set: (v: boolean) => void }) {
  return (
    <Button type="button" variant={on ? "default" : "outline"} size="sm" aria-pressed={on} onClick={() => set(!on)} className="min-h-11">
      <Dices aria-hidden="true" /> Creativity: {on ? "on" : "off"}
    </Button>
  );
}

function Rounds({ data, creative }: { data: NextWordData; creative: boolean }) {
  const [i, setI] = React.useState(0);
  const [guesses, setGuesses] = React.useState<Record<string, string>>({});
  const [revealed, setRevealed] = React.useState<Record<string, boolean>>({});
  const [modelPick, setModelPick] = React.useState<Record<string, string>>({});

  const r = data.rounds[i];
  const shown = revealed[r.id];
  const model = modelPick[r.id] ?? [...r.options].sort((a, b) => b.p - a.p)[0].word;
  const choices = [...r.options].sort((a, b) => a.word.localeCompare(b.word));

  function reveal(word?: string) {
    if (word) setGuesses((g) => ({ ...g, [r.id]: word }));
    setRevealed((s) => ({ ...s, [r.id]: true }));
    setModelPick((m) => ({ ...m, [r.id]: pickWord(r.options, creative) }));
  }

  const modelWrong = r.truth && model !== r.truth;
  return (
    <div>
      <p className="text-sm font-semibold text-muted-foreground">
        Sentence {i + 1} of {data.rounds.length}
      </p>
      <p className="mt-1 font-display text-xl font-bold sm:text-2xl">
        {r.start} <span className="inline-block min-w-16 border-b-4 border-progress text-brand-ink">{shown ? model : " "}</span>
      </p>
      <p className="mt-3 text-sm">What word comes next? Tap your guess.</p>
      <div role="group" aria-label={`Your guess for: ${r.start}`} className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {choices.map((o) => (
          <Button
            key={o.word}
            type="button"
            variant={guesses[r.id] === o.word ? "default" : "outline"}
            aria-pressed={guesses[r.id] === o.word}
            onClick={() => reveal(o.word)}
            className="whitespace-normal leading-tight"
          >
            {o.word}
          </Button>
        ))}
      </div>
      {!shown && (
        <Button type="button" variant="link" size="sm" className="mt-1 px-0" onClick={() => reveal()}>
          Skip: just show me
        </Button>
      )}
      <div aria-live="polite">
        {shown && (
          <div className="mt-4 rounded-md bg-card p-3 sm:p-4">
            <p className="mb-2 text-sm">
              {guesses[r.id] ? (
                <>
                  You guessed <strong>{guesses[r.id]}</strong>.{" "}
                </>
              ) : null}
              The model picked <strong className="text-brand-ink">{model}</strong>
              {creative ? " (creativity on: it sometimes takes a less likely word)." : " (the most likely word)."}
            </p>
            <Bars options={r.options} mine={guesses[r.id]} model={model} label={`The model's top next words after "${r.start}"`} />
            {modelWrong && (
              <p className="mt-3 rounded-sm bg-retry-soft p-2 text-sm">
                <strong className="text-retry">But it&apos;s not true.</strong> The right answer is <strong>{r.truth}</strong>. Most likely to be written is not the same as
                true.
              </p>
            )}
            {r.note && <p className="mt-3 text-sm">{r.note}</p>}
            {creative && (
              <Button type="button" variant="ghost" size="sm" className="mt-2" onClick={() => setModelPick((m) => ({ ...m, [r.id]: pickWord(r.options, true) }))}>
                <Dices aria-hidden="true" /> Let it pick again
              </Button>
            )}
          </div>
        )}
      </div>
      {data.rounds.length > 1 && (
        <div className="mt-4 flex justify-between gap-2">
          <Button type="button" variant="outline" disabled={i === 0} onClick={() => setI(i - 1)}>
            <ArrowLeft aria-hidden="true" /> Back
          </Button>
          <Button type="button" variant={shown ? "default" : "outline"} disabled={i === data.rounds.length - 1} onClick={() => setI(i + 1)}>
            Next sentence <ArrowRight aria-hidden="true" />
          </Button>
        </div>
      )}
    </div>
  );
}

/**
 * autoPick (lesson 1.6, "Likely is not the same as true"): the chatbot picks, not the learner. The words and
 * their odds are read-only. Creativity off: always the top word. On: each "Pick again" samples by the odds,
 * and a running tally shows the spread. One polite live region says each pick once.
 */
function AutoPick({ data, creative }: { data: NextWordData; creative: boolean }) {
  const r = data.rounds[0];
  const [rand] = React.useState(makeRand);
  const [pick, setPick] = React.useState<string | null>(null);
  const [count, setCount] = React.useState(0);
  const [tally, setTally] = React.useState<Record<string, number>>({});
  const [lastMode, setLastMode] = React.useState(creative);
  // Switching Creativity starts over: off goes back to "always the top word", and the tally restarts.
  if (lastMode !== creative) {
    setLastMode(creative);
    setPick(null);
    setTally({});
    setCount(0);
  }
  const choose = () => {
    const w = pickWord(r.options, creative, rand);
    setPick(w);
    setCount((n) => n + 1);
    setTally((t) => ({ ...t, [w]: (t[w] ?? 0) + 1 }));
  };
  const spread = Object.entries(tally).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const wrong = pick && r.truth && pick !== r.truth;
  return (
    <div>
      <p className="font-display text-xl font-bold sm:text-2xl">
        {r.start} <span className="inline-block min-w-16 border-b-4 border-progress text-brand-ink">{pick ? `${pick}.` : " "}</span>
      </p>
      <div className="mt-3 rounded-md bg-card p-3 sm:p-4">
        <Bars options={r.options} model={pick ?? undefined} label={`The chatbot's top next words after "${r.start}"`} />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button type="button" onClick={choose}>
          <Dices aria-hidden="true" /> {pick ? "Pick again" : "Let the chatbot pick"}
        </Button>
        {creative && spread.length > 0 && (
          <p className="text-sm font-semibold" aria-label={`Picks so far: ${spread.map(([w, n]) => `${w} ${n}`).join(", ")}`}>
            {spread.map(([w, n]) => `${w} ${n}`).join(" · ")}
          </p>
        )}
      </div>
      <div aria-live="polite" className="sr-only">
        {pick ? `Pick ${count}: the chatbot picked ${pick}.` : ""}
      </div>
      {pick && (
        <div className="mt-3 grid gap-2">
          <p className="text-sm">
            The chatbot picked <strong className="text-brand-ink">{pick}</strong>
            {creative ? " (Creativity on: it sometimes takes a less likely word)." : " (Creativity off: always the most likely word)."}
          </p>
          {wrong && (
            <p className="rounded-sm bg-retry-soft p-2 text-sm">
              <strong className="text-retry">But it&apos;s not true.</strong> The right answer is <strong>{r.truth}</strong>. Most likely to be written is not the same as true.
            </p>
          )}
          {r.note && <p className="text-sm">{r.note}</p>}
        </div>
      )}
    </div>
  );
}

function Chain({ data, creative }: { data: NextWordData; creative: boolean }) {
  const chain = data.chain!;
  const [words, setWords] = React.useState<string[]>([]);
  const step = chain.steps[words.length];
  const done = words.length >= chain.steps.length;
  // "Pick a word yourself" buttons: a fresh random order for each step on every page load, never the file's
  // order, so the most likely word isn't always first (Itai, Dec 4). Picked in the browser after hydration.
  const orders = useClientOnce(() => chain.steps.map((st) => shuffledNotInOrder(st)));
  const own = orders?.[words.length] ?? step;
  const add = (w: string) => setWords((ws) => [...ws, w]);

  return (
    <div>
      <p className="font-display text-xl font-bold sm:text-2xl" aria-live="polite">
        {chain.start}
        {words.length > 0 && (/^[.,!?:;]/.test(words[0]) ? "" : " ")}
        <span className="text-brand-ink">{joinWords(words)}</span>
        {!done && <span className="ml-1 inline-block w-8 border-b-4 border-progress" aria-hidden="true" />}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        Word {Math.min(words.length + 1, chain.steps.length)} of {chain.steps.length}. Each new word is just another next-word guess.
      </p>
      {!done ? (
        <div className="mt-3 rounded-md bg-card p-3 sm:p-4">
          <Bars options={step} label="Top next words now" />
          <div className="mt-3 flex flex-wrap gap-2">
            <Button type="button" onClick={() => add(pickWord(step, creative))}>
              <Plus aria-hidden="true" /> {creative ? "Let the model pick" : "Add the top word"}
            </Button>
            <div role="group" aria-label="Or pick a word yourself" aria-busy={!orders} className={cn("js-shuffle flex flex-wrap gap-2", !orders && "invisible")}>
              {own.map((o) => (
                <Button key={o.word} type="button" variant="outline" size="sm" className="min-h-11" onClick={() => add(o.word)}>
                  {o.word}
                </Button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <p className="mt-3 flex items-center gap-2 rounded-md bg-card p-3 font-semibold">
          <Check aria-hidden="true" className="size-5 text-success" /> Done: {chain.steps.length} guesses in a row made a sentence.
        </p>
      )}
      {chain.note && <p className="mt-2 text-sm">{chain.note}</p>}
      {words.length > 0 && (
        <Button type="button" variant="ghost" size="sm" className="mt-2" onClick={() => setWords((ws) => ws.slice(0, -1))}>
          <Undo2 aria-hidden="true" /> Undo last word
        </Button>
      )}
    </div>
  );
}

/**
 * "Ask the chatbot": tap a question, see the whole answer at once (Itai, Dec 3: no typing effect and no
 * "Show the whole answer" toggle; it only showed while typing, so it was easy to miss). Every part of the
 * answer is open: how it chose its first words (when the lesson gives them), the note and a better answer.
 */
function Chat({ data }: { data: NextWordData }) {
  const [active, setActive] = React.useState<string | null>(null);
  const q = data.chat.find((c) => c.id === active);

  return (
    <div>
      <div role="group" aria-label="Ask the chatbot" className="grid gap-2 sm:grid-cols-2">
        {data.chat.map((c) => (
          <Button
            key={c.id}
            type="button"
            variant={active === c.id ? "default" : "outline"}
            aria-pressed={active === c.id}
            onClick={() => setActive(c.id)}
            className="h-auto min-h-11 justify-start whitespace-normal py-2 text-left leading-snug"
          >
            <MessageCircle aria-hidden="true" /> {c.ask}
          </Button>
        ))}
      </div>
      {q && (
        <div className="mt-4 grid gap-3" data-chat-answer={q.id}>
          <p className="ml-auto max-w-[85%] rounded-lg rounded-br-sm bg-primary px-3 py-2 text-primary-foreground">{q.ask}</p>
          <div className="max-w-[90%] rounded-lg rounded-bl-sm bg-card px-3 py-2" aria-live="polite">
            <span className="sr-only">Chatbot says: </span>
            {q.answer}
          </div>
          {q.steps.length > 0 && (
            <div className="rounded-md bg-card p-3 sm:p-4">
              <h4 className="font-bold">How it chose its first words</h4>
              <div className="mt-2 grid gap-4">
                {q.steps.map((st, i) => {
                  const top = [...st.options].sort((a, b) => b.p - a.p)[0].word;
                  return (
                    <div key={i}>
                      <p className="mb-1 text-sm">
                        After <q className="font-semibold">{st.said || q.ask}</q>
                      </p>
                      <Bars options={st.options} model={top} label={`Next words after "${st.said || q.ask}"`} />
                    </div>
                  );
                })}
              </div>
              <p className="mt-3 text-sm">{q.stepsNote || "Every step looked likely, so the whole answer sounds smooth and sure."}</p>
            </div>
          )}
          {q.note && <p className="text-sm">{q.note}</p>}
          {q.better && (
            <p className="rounded-md border-2 border-success bg-success-soft p-3">
              <strong className="text-success">A better answer: </strong>
              {q.better}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

const TOKEN_COLOURS = ["bg-[#dbeafe] text-[#102a4c]", "bg-[#fde7c7] text-[#3d2600]", "bg-[#dcf3e5] text-[#0f3b24]", "bg-[#efe1f6] text-[#3a1d47]"];

/** Starts hidden: the lesson asks the learner to tap "Show tokens" to see the split and count. */
function Tokens({ data }: { data: NextWordData }) {
  const [on, setOn] = React.useState(false);
  return (
    <div className="grid gap-3">
      <Button type="button" variant={on ? "default" : "outline"} size="sm" aria-pressed={on} onClick={() => setOn(!on)} className="min-h-11 justify-self-start">
        {on ? "Hide tokens" : "Show tokens"}
      </Button>
      {data.tokens.map((t) => (
        <div key={t.id} className="rounded-md bg-card p-3">
          {on ? (
            <>
              <p className="sr-only">
                {t.text} splits into {t.pieces.length} tokens: {t.pieces.map((p) => (p.trim() ? `"${p}"` : p === " " ? "space" : `${p.length} spaces`)).join(", ")}
              </p>
              <p aria-hidden="true" className="flex flex-wrap gap-y-1 font-mono text-base">
                {t.pieces.map((p, i) => (
                  <span key={i} className={cn("whitespace-pre rounded-sm px-0.5", TOKEN_COLOURS[i % TOKEN_COLOURS.length])}>
                    {p.replace(/ /g, "·")}
                  </span>
                ))}
              </p>
            </>
          ) : (
            <p className="text-base">{t.text}</p>
          )}
          {on && (
            <p className="mt-1 text-xs text-muted-foreground">
              <strong>{t.pieces.length} tokens</strong> (· marks a space)
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

export function NextWordPicker({ data }: { data: NextWordData }) {
  const [creative, setCreative] = React.useState(false);
  const [nonce, setNonce] = React.useState(0);
  const parts = [
    data.rounds.length > 0 && "rounds",
    data.chain && "chain",
    data.chat.length > 0 && "chat",
    data.tokens.length > 0 && "tokens",
  ].filter(Boolean) as string[];
  const showCreativity = data.creativity && (data.rounds.length > 0 || data.chain);
  const heading = (t: string) => parts.length > 1 && <h3 className="mb-3 text-lg font-bold">{t}</h3>;

  return (
    <WidgetFrame
      id={data.id}
      title={data.title || (data.place === "try" ? "Try it" : "Break it")}
      prompt={data.prompt}
      place={data.place}
      onReset={() => {
        setCreative(false);
        setNonce((n) => n + 1);
      }}
    >
      {showCreativity && (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <CreativityToggle on={creative} set={setCreative} />
          <p className="text-sm text-muted-foreground">
            {creative ? "On: the model sometimes picks a less likely word." : "Off: the model always picks the most likely word."}
          </p>
        </div>
      )}
      <div className="grid gap-8">
        {data.rounds.length > 0 && (
          <div>
            {heading("Guess the next word")}
            {data.autoPick ? <AutoPick key={nonce} data={data} creative={creative} /> : <Rounds key={nonce} data={data} creative={creative} />}
          </div>
        )}
        {data.chain && (
          <div>
            {heading("Build a sentence")}
            <Chain key={nonce} data={data} creative={creative} />
          </div>
        )}
        {data.chat.length > 0 && (
          <div>
            {heading("Ask the chatbot")}
            <Chat key={nonce} data={data} />
          </div>
        )}
        {data.tokens.length > 0 && (
          <div>
            {heading("See the tokens")}
            <Tokens key={nonce} data={data} />
          </div>
        )}
      </div>
    </WidgetFrame>
  );
}
