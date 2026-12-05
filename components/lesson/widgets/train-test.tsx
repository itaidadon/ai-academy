"use client";

import { prefersLessMotion } from "@/lib/motion";
import * as React from "react";
import { Brain, Check, CircleHelp, FlaskConical, Plus, Wrench, X } from "lucide-react";
import type { TrainTestData, TTCard } from "@/lib/widgets";
import { clueShares, numberRanges, predict, type Example } from "@/lib/train-test-model";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { shuffledNotInOrder } from "@/lib/quiz";
import { useClientOnce } from "@/lib/use-client-once";
import { WidgetFrame } from "./widget-frame";

// Simple drawn backgrounds for cards without a photo (emoji on top). Photo cards skip them: the photo is the scene.
const SCENES: Record<TTCard["scene"], string> = {
  none: "linear-gradient(180deg, #eef2f7 0%, #e3e8ef 100%)",
  snow: "linear-gradient(180deg, #cfe3f5 0%, #e8f1fa 58%, #ffffff 58%, #f2f6fa 100%)",
  grass: "linear-gradient(180deg, #bfe3fb 0%, #dff1fc 58%, #7cc46a 58%, #5aa64a 100%)",
  sky: "linear-gradient(180deg, #8ec9f2 0%, #cfe9fb 100%)",
  indoor: "linear-gradient(180deg, #f4e9d8 0%, #f4e9d8 62%, #c99f6e 62%, #b78a59 100%)",
  night: "linear-gradient(180deg, #1c2340 0%, #2c365e 62%, #20283f 62%, #161b2e 100%)",
  water: "linear-gradient(180deg, #cfe9fb 0%, #cfe9fb 50%, #5aa7d6 50%, #3b86b8 100%)",
  sand: "linear-gradient(180deg, #cfe9fb 0%, #e5f3fc 58%, #f1d79b 58%, #e3c27c 100%)",
};
const SIZE: Record<TTCard["size"], string> = { small: "text-2xl", medium: "text-4xl", big: "text-5xl" };

function CardArt({ card, eager = false }: { card: TTCard; eager?: boolean }) {
  if (card.photo) {
    // Self-hosted photo (public/card-photos/), shown whole on a blurred copy of itself. The name is on the frame;
    // the img is decorative (alt=""). The first row loads at once, the rest when scrolled near.
    return (
      <div role="img" aria-label={card.name} className="card-photo rounded-sm border" style={{ ["--src" as string]: `url(${card.photo})` }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={card.photo} alt="" width={480} height={360} loading={eager ? "eager" : "lazy"} decoding="async" />
      </div>
    );
  }
  return (
    <div
      role="img"
      aria-label={card.name}
      className={cn("flex h-20 items-end justify-center overflow-hidden rounded-sm border sm:h-24", card.artSvg ? "pb-0" : "pb-2")}
      style={{ background: SCENES[card.scene] }}
    >
      {card.artSvg ? (
        // Our own checked SVG (scripts/svg.mjs), inlined so its strokes and fills follow the theme.
        <span className="train-art flex h-full w-full items-end justify-center pt-1 [&>svg]:h-full [&>svg]:w-auto" dangerouslySetInnerHTML={{ __html: card.artSvg }} />
      ) : (
        <span aria-hidden="true" className={cn("leading-none drop-shadow-sm", SIZE[card.size])}>
          {card.emoji}
        </span>
      )}
    </div>
  );
}

function ClueChips({ card, data }: { card: TTCard; data: TrainTestData }) {
  return (
    <ul aria-label="Clues the model can see" className="mt-2 flex flex-wrap gap-1">
      {data.features.map((f) => (
        <li key={f.key} className="rounded-pill bg-muted px-2 py-0.5 text-xs">
          <span className="text-muted-foreground">{f.label}:</span> <span className="font-semibold">{String(card.clues[f.key])}</span>
        </li>
      ))}
    </ul>
  );
}

/** wrong: training cards whose label didn't match the card when Train was pressed. */
type Trained = { examples: Example[]; withFix: boolean; wrong: string[] };

const MISLABELED_FALLBACK = "The model learned exactly what the labels taught it, and some labels don't match their cards. Fixing those labels and training again will help.";

export function TrainTest({ data }: { data: TrainTestData }) {
  const [labels, setLabels] = React.useState<Record<string, string>>({});
  const [trained, setTrained] = React.useState<Trained | null>(null);
  const [fixed, setFixed] = React.useState(false);
  const [newShown, setNewShown] = React.useState(false);
  const newRef = React.useRef<HTMLHeadingElement>(null);
  const resultsRef = React.useRef<HTMLHeadingElement>(null);

  // Training, test and "new" test cards each show in a fresh random order on every page load, never the file's
  // order (Itai, Dec 4). Only the display order changes: the model trains and scores on the file order, so
  // scores and counts are the same as before. Picked in the browser after hydration (hidden until then).
  const order = useClientOnce(() => ({
    train: shuffledNotInOrder(data.train),
    test: shuffledNotInOrder(data.test),
    newTest: shuffledNotInOrder(data.newTest?.cards ?? []),
  }));
  const trainShown = order?.train ?? data.train;
  const byOrder = <T extends { card: TTCard }>(list: T[], cards: TTCard[] | undefined) =>
    cards ? cards.map((c) => list.find((x) => x.card.id === c.id)!).filter(Boolean) : list;

  const labelName = (key: string) => data.labels.find((l) => l.key === key)?.label ?? key;
  const ranges = React.useMemo(
    () => numberRanges(data.features, [...data.train, ...data.test, ...(data.fix?.cards ?? []), ...(data.newTest?.cards ?? [])]),
    [data]
  );

  const labelled = data.train.filter((c) => labels[c.id]).length;
  const allLabelled = labelled === data.train.length;
  const fixCards = fixed && data.fix ? data.fix.cards : [];

  const currentExamples = (): Example[] => [
    ...data.train.filter((c) => labels[c.id]).map((c) => ({ clues: c.clues, label: labels[c.id] })),
    ...fixCards.map((c) => ({ clues: c.clues, label: c.answer })),
  ];
  // Training is "stale" when labels changed after the last Train press.
  const stale =
    trained !== null &&
    (trained.withFix !== fixed || JSON.stringify(trained.examples) !== JSON.stringify(currentExamples()));

  function train(withFix = fixed) {
    const ex = [
      ...data.train.filter((c) => labels[c.id]).map((c) => ({ clues: c.clues, label: labels[c.id] })),
      ...(withFix && data.fix ? data.fix.cards.map((c) => ({ clues: c.clues, label: c.answer })) : []),
    ];
    setTrained({ examples: ex, withFix, wrong: data.train.filter((c) => labels[c.id] && labels[c.id] !== c.answer).map((c) => c.id) });
    requestAnimationFrame(() => resultsRef.current?.focus());
  }

  function fillRest() {
    setLabels((l) => {
      const next = { ...l };
      for (const c of data.train) if (!next[c.id]) next[c.id] = c.answer;
      return next;
    });
  }

  function applyFix() {
    setFixed(true);
    train(true);
  }

  function reset() {
    setLabels({});
    setTrained(null);
    setFixed(false);
    setNewShown(false);
  }

  const guesses = trained
    ? data.test.map((c) => ({
        card: c,
        guess: predict(data.features, trained.examples, c.clues, { k: data.k, unsureBelow: data.unsureBelow, farAway: data.farAway, ranges }),
      }))
    : [];
  const right = guesses.filter((g) => g.guess.label === g.card.answer).length;
  const groups = [...new Set(data.test.map((c) => c.group).filter(Boolean))] as string[];
  const shares = trained && data.showClues ? clueShares(data.features, trained.examples, data.k, ranges) : [];
  const mislabelled = data.train.filter((c) => labels[c.id] && labels[c.id] !== c.answer);
  // afterTest/afterFix: {correct}, {total} and {wrong} come from the live score.
  // With onlyIfLabelsMatch (default), they only show when the model trained on the expected labels.
  const trainedAsExpected = trained !== null && !stale && trained.examples.length === data.train.length + fixCards.length && mislabelled.length === 0;
  // Trained on labels that don't match the cards: the lesson's story (afterTest, the fix, "Right" ticks)
  // would teach the wrong cause, so it's hidden and the real cause is explained instead (Brief #23).
  const wrongTraining = trained !== null && trained.wrong.length > 0;
  const showAfterText = (!data.onlyIfLabelsMatch || trainedAsExpected) && !wrongTraining;
  const cardRefs = React.useRef<Record<string, HTMLLIElement | null>>({});
  function fixLabels() {
    // The first marked card on screen (shown order).
    const first = trainShown.find((c) => trained?.wrong.includes(c.id) && labels[c.id] !== c.answer) ?? trainShown.find((c) => trained?.wrong.includes(c.id));
    const el = first ? cardRefs.current[first.id] : null;
    if (!el) return;
    el.scrollIntoView({ block: "center", behavior: prefersLessMotion() ? "auto" : "smooth" });
    el.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true });
  }
  const fill = (t: string, ok: number, total: number) =>
    t.replace(/\{correct\}/g, String(ok)).replace(/\{total\}/g, String(total)).replace(/\{wrong\}/g, String(total - ok));

  const guess = (c: TTCard) =>
    predict(data.features, trained!.examples, c.clues, { k: data.k, unsureBelow: data.unsureBelow, farAway: data.farAway, ranges });
  const newGuesses = trained && data.newTest ? data.newTest.cards.map((c) => ({ card: c, guess: guess(c) })) : [];
  const newRight = newGuesses.filter((g) => g.guess.label === g.card.answer).length;
  // When the "test" cards are copies of the training cards (lesson 11), say so instead of "new cards".
  const testIsTrainingSet = data.test.every((t) =>
    data.train.some((c) => c.name === t.name && JSON.stringify(c.clues) === JSON.stringify(t.clues))
  );

  function showNewTest() {
    setNewShown(true);
    requestAnimationFrame(() => newRef.current?.focus());
  }

  const renderGrid = (list: { card: TTCard; guess: ReturnType<typeof guess> }[], which: string) => {
    return (
      <ul data-cards={which} className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {list.map(({ card, guess: g }, i) => {
          const ok = g.label === card.answer;
          const showOk = ok && !wrongTraining;
          return (
            <li key={card.id} className={cn("flex flex-col rounded-md border-2 bg-card p-2 sm:p-3", wrongTraining ? "border-border" : ok ? "border-success" : "border-retry")}>
              <CardArt card={card} eager={i < 4} />
              <p className="mt-2 text-sm font-semibold leading-snug">{card.name}</p>
              <ClueChips card={card} data={data} />
              <p className="mt-2 flex flex-wrap items-center gap-x-1 gap-y-0.5 text-sm">
                <span>
                  Model says: <strong>{labelName(g.label)}</strong>
                </span>
                {g.unsure && <span className="whitespace-nowrap rounded-pill bg-muted px-2 text-xs font-semibold">not sure</span>}
              </p>
              {!ok && !wrongTraining && (
                <p className="mt-1 flex items-start gap-1 text-sm font-semibold text-retry">
                  <X aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                  {`Not quite: it's ${labelName(card.answer)}`}
                </p>
              )}
              {showOk && (
                <p className="mt-1 flex items-start gap-1 text-sm font-semibold text-success">
                  <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                  Right
                </p>
              )}
              {g.unsure && (
                <p className="mt-1 flex items-start gap-1 text-xs text-muted-foreground">
                  <CircleHelp aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                  {g.reasons.join(" ")}
                </p>
              )}
              {card.note && <p className="mt-1 text-xs text-muted-foreground">{card.note}</p>}
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <WidgetFrame id={data.id} title={data.title || (data.place === "try" ? "Try it" : "Break it")} prompt={data.prompt} place={data.place} onReset={reset}>
      {/* Step 1: label the training cards */}
      <h3 className="text-lg font-bold">1. Label the training cards</h3>
      <div className="mt-2 flex items-center gap-3">
        <Progress value={(labelled / data.train.length) * 100} label="Training cards labelled" className="bg-card" />
        <span className="shrink-0 text-sm font-semibold tabular-nums">
          {labelled}/{data.train.length} labelled
        </span>
      </div>
      <ul data-cards="train" aria-busy={!order} className={cn("js-shuffle mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4", !order && "invisible")}>
        {/* Fix cards ("new") join at the end, after the shuffled training cards. */}
        {[...trainShown, ...fixCards].map((card, i) => {
          const isFix = fixCards.includes(card);
          const chosen = isFix ? card.answer : labels[card.id];
          const marked = !isFix && wrongTraining && !!labels[card.id] && labels[card.id] !== card.answer;
          return (
            <li
              key={card.id}
              ref={(el) => {
                cardRefs.current[card.id] = el;
              }}
              className={cn("flex flex-col rounded-md border-2 bg-card p-2 sm:p-3", isFix && "border-success", marked && "border-retry bg-retry-soft")}
            >
              <CardArt card={card} eager={i < 4} />
              <p className="mt-2 text-sm font-semibold leading-snug">
                {card.name}
                {isFix && <span className="ml-1 rounded-pill bg-success-soft px-2 text-xs text-success">new</span>}
              </p>
              <ClueChips card={card} data={data} />
              {marked && (
                <p className="mt-2 flex items-start gap-1 text-sm font-semibold text-retry">
                  <X aria-hidden="true" className="mt-0.5 size-4 shrink-0" /> This label doesn&apos;t match the card
                </p>
              )}
              {isFix ? (
                <p className="mt-2 text-sm">
                  Label: <strong>{labelName(card.answer)}</strong>
                </p>
              ) : (
                <div role="group" aria-label={`Label for ${card.name}`} className="mt-auto flex flex-wrap gap-1.5 pt-2">
                  {data.labels.map((l) => (
                    <Button
                      key={l.key}
                      type="button"
                      size="sm"
                      variant={chosen === l.key ? "default" : "outline"}
                      aria-pressed={chosen === l.key}
                      onClick={() => setLabels((s) => ({ ...s, [card.id]: l.key }))}
                      className="min-h-11 flex-1 whitespace-normal px-2 leading-tight"
                    >
                      {l.label}
                    </Button>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {mislabelled.length > 0 && !wrongTraining && (
        <p className="mt-3 rounded-sm bg-card p-2 text-sm">
          Heads-up: {mislabelled.length} {mislabelled.length === 1 ? "label doesn't" : "labels don't"} match {mislabelled.length === 1 ? "its card" : "their cards"}. The model will learn them anyway. That is how real models learn bad habits.
        </p>
      )}

      {/* Step 2: train */}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button type="button" onClick={() => train()} disabled={labelled === 0}>
          <Brain aria-hidden="true" /> {trained ? "Train again" : "Train"}
        </Button>
        {!allLabelled && (
          <Button type="button" variant="outline" onClick={fillRest}>
            Label the rest for me
          </Button>
        )}
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {labelled === 0
            ? "Label at least one card to train."
            : !allLabelled
              ? `You can train now with ${labelled} card${labelled === 1 ? "" : "s"}, or label them all first.`
              : stale
                ? "You changed something. Press Train again to update the model."
                : trained
                  ? `Trained on ${trained.examples.length} cards.`
                  : "All labelled. Press Train."}
        </p>
      </div>

      {/* Step 3: test */}
      {trained && (
        <div className="mt-6">
          <h3 ref={resultsRef} tabIndex={-1} className="text-lg font-bold">
            {testIsTrainingSet ? "2. The model guesses its training cards" : "2. The model guesses new cards"}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {testIsTrainingSet
              ? "These are the same cards it trained on."
              : "It has never seen these cards. It only has your training cards to go on."}
          </p>
          {wrongTraining && (
            <div role="status" className="mt-3 rounded-md border-[1.5px] border-retry bg-retry-soft p-3 sm:p-4">
              <p>{data.mislabeled || MISLABELED_FALLBACK}</p>
              <Button type="button" variant="outline" className="mt-2" onClick={fixLabels}>
                <Wrench aria-hidden="true" /> Fix my labels
              </Button>
            </div>
          )}
          {renderGrid(byOrder(guesses, order?.test), "test")}

          <div aria-live="polite" className="mt-4 rounded-md bg-card p-3 sm:p-4">
            <p className="font-bold">
              Score: {right} of {data.test.length} right{stale && " (before your latest changes)"}.
            </p>
            {groups.length > 0 && (
              <ul className="mt-1 text-sm">
                {groups.map((g) => {
                  const inGroup = guesses.filter((x) => x.card.group === g);
                  const ok = inGroup.filter((x) => x.guess.label === x.card.answer).length;
                  return (
                    <li key={g}>
                      Right for {g}: <strong>{Math.round((ok / inGroup.length) * 100)}%</strong> ({ok} of {inGroup.length})
                    </li>
                  );
                })}
              </ul>
            )}
            {showAfterText && !fixed && data.afterTest && <p className="mt-2 text-sm">{fill(data.afterTest, right, data.test.length)}</p>}
            {showAfterText && fixed && data.afterFix && <p className="mt-2 text-sm">{fill(data.afterFix, right, data.test.length)}</p>}
          </div>

          {/* Optional second test: same trained model, cards it never saw */}
          {data.newTest && (
            <div className="mt-6">
              {!newShown ? (
                <Button type="button" variant="progress" onClick={showNewTest}>
                  <FlaskConical aria-hidden="true" /> {data.newTest.button}
                </Button>
              ) : (
                <>
                  <h3 ref={newRef} tabIndex={-1} className="text-lg font-bold">
                    3. Same model, new cards
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">It has never seen these cards. It only has your training cards to go on.</p>
                  {renderGrid(byOrder(newGuesses, order?.newTest), "newTest")}
                  <div aria-live="polite" className="mt-4 rounded-md bg-card p-3 sm:p-4">
                    <p className="font-bold">
                      Score on new cards: {newRight} of {data.newTest.cards.length} right{stale && " (before your latest changes)"}.
                    </p>
                    {showAfterText && data.newTest.afterTest && <p className="mt-2 text-sm">{fill(data.newTest.afterTest, newRight, data.newTest.cards.length)}</p>}
                  </div>
                </>
              )}
            </div>
          )}

          {shares.length > 1 && (
            <div className="mt-4 rounded-md bg-card p-3 sm:p-4">
              <h4 className="font-bold">What the model looked at</h4>
              <p className="text-sm text-muted-foreground">How much each clue drove its guesses, based on your training cards.</p>
              <ul className="mt-2 grid gap-2">
                {shares.map((s) => (
                  <li key={s.key} className="grid grid-cols-[6.5rem_1fr_3rem] items-center gap-2 text-sm sm:grid-cols-[9rem_1fr_3rem]">
                    <span className="truncate font-semibold">{s.label}</span>
                    <span
                      role="meter"
                      aria-label={`${s.label}: ${s.share}%`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={s.share}
                      className="h-3 overflow-hidden rounded-pill bg-muted"
                    >
                      <span className="block h-full rounded-pill bg-primary transition-[width] duration-500" style={{ width: `${s.share}%` }} />
                    </span>
                    <span className="text-right font-semibold tabular-nums">{s.share}%</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {data.fix && !wrongTraining && (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button type="button" variant="progress" onClick={applyFix} disabled={fixed}>
                {fixed ? <Check aria-hidden="true" /> : <Wrench aria-hidden="true" />}
                {fixed ? `Added ${data.fix.cards.length} card${data.fix.cards.length === 1 ? "" : "s"}` : data.fix.button}
              </Button>
              {!fixed && data.fix.note && <p className="text-sm">{data.fix.note}</p>}
              {fixed && (
                <p className="flex items-center gap-1 text-sm">
                  <Plus aria-hidden="true" className="size-4" /> The new cards are in the training set above (marked &ldquo;new&rdquo;). The model retrained.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </WidgetFrame>
  );
}
