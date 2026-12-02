"use client";

import { prefersLessMotion } from "@/lib/motion";
import * as React from "react";
import { ArrowLeft, ArrowRight, Check, Dices, FastForward, MessageCircle, Plus, Undo2 } from "lucide-react";
import type { NextWordData, NWOption } from "@/lib/widgets";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { WidgetFrame } from "./widget-frame";

/** Model's pick: the top word, or (creativity on) a weighted random pick that sometimes takes a less likely word. */
function pickWord(options: NWOption[], creative: boolean) {
  const sorted = [...options].sort((a, b) => b.p - a.p);
  if (!creative) return sorted[0].word;
  const weights = sorted.map((o) => Math.pow(o.p, 1 / 1.5)); // a little flatter than the real odds
  let r = Math.random() * weights.reduce((s, x) => s + x, 0);
  for (let i = 0; i < sorted.length; i++) {
    r -= weights[i];
    if (r <= 0) return sorted[i].word;
  }
  return sorted[0].word;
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

function Chain({ data, creative }: { data: NextWordData; creative: boolean }) {
  const chain = data.chain!;
  const [words, setWords] = React.useState<string[]>([]);
  const step = chain.steps[words.length];
  const done = words.length >= chain.steps.length;
  const add = (w: string) => setWords((ws) => [...ws, w]);

  return (
    <div>
      <p className="font-display text-xl font-bold sm:text-2xl" aria-live="polite">
        {chain.start} <span className="text-brand-ink">{words.join(" ")}</span>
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
            <div role="group" aria-label="Or pick a word yourself" className="flex flex-wrap gap-2">
              {step.map((o) => (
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

function Chat({ data }: { data: NextWordData }) {
  const [active, setActive] = React.useState<string | null>(null);
  const [shownWords, setShownWords] = React.useState(0);
  const [showBetter, setShowBetter] = React.useState(false);
  const q = data.chat.find((c) => c.id === active);
  const words = q ? q.answer.split(/\s+/) : [];
  const typing = q !== undefined && shownWords < words.length;

  React.useEffect(() => {
    if (!typing) return;
    const t = window.setTimeout(() => setShownWords((n) => n + 1), 140);
    return () => window.clearTimeout(t);
  }, [typing, shownWords]);

  function ask(id: string) {
    setActive(id);
    setShowBetter(false);
    const reduce = prefersLessMotion();
    const len = data.chat.find((c) => c.id === id)!.answer.split(/\s+/).length;
    setShownWords(reduce ? len : 0);
  }

  return (
    <div>
      <div role="group" aria-label="Ask the chatbot" className="grid gap-2 sm:grid-cols-2">
        {data.chat.map((c) => (
          <Button
            key={c.id}
            type="button"
            variant={active === c.id ? "default" : "outline"}
            aria-pressed={active === c.id}
            onClick={() => ask(c.id)}
            className="h-auto min-h-11 justify-start whitespace-normal py-2 text-left leading-snug"
          >
            <MessageCircle aria-hidden="true" /> {c.ask}
          </Button>
        ))}
      </div>
      {q && (
        <div className="mt-4 grid gap-3">
          <p className="ml-auto max-w-[85%] rounded-lg rounded-br-sm bg-primary px-3 py-2 text-primary-foreground">{q.ask}</p>
          <div className="max-w-[90%] rounded-lg rounded-bl-sm bg-card px-3 py-2">
            <span className="sr-only">Chatbot says: </span>
            <span aria-hidden={typing}>{words.slice(0, shownWords).join(" ")}</span>
            {typing && <span aria-hidden="true" className="ml-0.5 inline-block h-4 w-2 animate-pulse bg-foreground align-middle" />}
          </div>
          <div aria-live="polite" className="sr-only">
            {!typing ? `Chatbot answered: ${q.answer}` : ""}
          </div>
          {typing && (
            <Button type="button" variant="ghost" size="sm" className="justify-self-start" onClick={() => setShownWords(words.length)}>
              <FastForward aria-hidden="true" /> Show the whole answer
            </Button>
          )}
          {!typing && (
            <>
              {q.steps.length > 0 && (
                <div className="rounded-md bg-card p-3 sm:p-4">
                  <h4 className="font-bold">How it chose its first words</h4>
                  <div className="mt-2 grid gap-4">
                    {q.steps.map((s, i) => {
                      const top = [...s.options].sort((a, b) => b.p - a.p)[0].word;
                      return (
                        <div key={i}>
                          <p className="mb-1 text-sm">
                            After <q className="font-semibold">{s.said || q.ask}</q>
                          </p>
                          <Bars options={s.options} model={top} label={`Next words after "${s.said || q.ask}"`} />
                        </div>
                      );
                    })}
                  </div>
                  <p className="mt-3 text-sm">Every step looked likely, so the whole answer sounds smooth and sure.</p>
                </div>
              )}
              {q.note && <p className="text-sm">{q.note}</p>}
              {q.better &&
                (showBetter ? (
                  <p className="rounded-md border-2 border-success bg-success-soft p-3" aria-live="polite">
                    <strong className="text-success">A better answer: </strong>
                    {q.better}
                  </p>
                ) : (
                  <Button type="button" variant="progress" className="justify-self-start" onClick={() => setShowBetter(true)}>
                    Show a better answer
                  </Button>
                ))}
            </>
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
                {t.text} splits into {t.pieces.length} tokens: {t.pieces.map((p) => `"${p}"`).join(", ")}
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
            <Rounds key={nonce} data={data} creative={creative} />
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
