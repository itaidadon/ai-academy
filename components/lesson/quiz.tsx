"use client";

import * as React from "react";
import { CheckCircle2, RotateCcw, Lightbulb } from "lucide-react";
import type { ChoiceQuestion, QuizQuestion, TextQuestion } from "@/lib/lessons";
import { isTextAnswerCorrect, shuffled } from "@/lib/quiz";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { markLessonDone, useDoneAtLoad } from "@/lib/progress-client";
import { LESSON_END_EVENT, LESSON_END_START, emitReward } from "@/lib/rewards-client";

/*
 * Quiz rules (approved by Itai):
 * - every answer, right or wrong, shows a short explanation
 * - unlimited retries
 * - no hearts, timers, waits or lock-outs
 * - typed answers ignore capitals and extra spaces; any listed equivalent counts
 */

type Result = { correct: boolean; explanation: string };

function Feedback({ result }: { result: Result | null }) {
  return (
    <div aria-live="polite">
      {result && (
        <div
          className={cn(
            "mt-3 flex gap-2 rounded-md border-[1.5px] p-3 text-base",
            result.correct ? "border-success bg-success-soft" : "border-retry bg-retry-soft"
          )}
        >
          {result.correct ? (
            <CheckCircle2 aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-success" />
          ) : (
            <Lightbulb aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-retry" />
          )}
          <p>
            <strong className={result.correct ? "text-success" : "text-retry"}>
              {result.correct ? "Right. " : "Not quite. "}
            </strong>
            {result.explanation}
          </p>
        </div>
      )}
    </div>
  );
}

const noSubscribe = () => () => {};

function ChoiceQ({ q, onResult }: { q: ChoiceQuestion; onResult: (r: Result | null) => void }) {
  const [picked, setPicked] = React.useState<string | null>(null);
  // Options are shuffled in the browser on every page load and every "Reset quiz" (which remounts
  // this), so the right answer isn't always in the same spot. Pages are built ahead of time, so the
  // server copy has no order yet (null) and the options stay hidden until the browser picks one.
  const [box] = React.useState<{ order: ChoiceQuestion["options"] | null }>(() => ({ order: null }));
  const order = React.useSyncExternalStore(
    noSubscribe,
    () => (box.order ??= shuffled(q.options)),
    () => null
  );
  const option = q.options.find((o) => o.id === picked);
  const result = option ? { correct: option.correct, explanation: option.why } : null;

  return (
    <>
      <div role="group" aria-label="Answer options" aria-busy={!order} className={cn("quiz-options mt-3 grid gap-2", !order && "invisible")}>
        {(order ?? q.options).map((o) => {
          const selected = picked === o.id;
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={selected}
              onClick={() => {
                setPicked(o.id);
                onResult({ correct: o.correct, explanation: o.why });
              }}
              className={cn(
                "flex min-h-11 items-center gap-2 rounded-md border-[1.5px] border-line-strong bg-card px-4 py-3 text-left font-semibold transition-colors hover:bg-surface-raised",
                selected && (o.correct ? "border-success bg-success-soft hover:bg-success-soft" : "border-retry bg-retry-soft hover:bg-retry-soft")
              )}
            >
              {selected && (o.correct
                ? <CheckCircle2 aria-hidden="true" className="size-5 shrink-0 text-success" />
                : <RotateCcw aria-hidden="true" className="size-5 shrink-0 text-retry" />)}
              <span>{o.text}</span>
            </button>
          );
        })}
      </div>
      <Feedback result={result} />
      {result && !result.correct && (
        <p className="mt-2 text-sm text-muted-foreground">Try again: pick another option whenever you like.</p>
      )}
    </>
  );
}

function TextQ({ q, onResult }: { q: TextQuestion; onResult: (r: Result | null) => void }) {
  const [value, setValue] = React.useState("");
  const [result, setResult] = React.useState<Result | null>(null);
  const inputId = React.useId();
  const inputRef = React.useRef<HTMLInputElement>(null);

  function check(e: React.FormEvent) {
    e.preventDefault();
    if (!value.trim()) return;
    const r = { correct: isTextAnswerCorrect(value, q.answers), explanation: q.explanation };
    setResult(r);
    onResult(r);
  }

  return (
    <form onSubmit={check} className="mt-3">
      <label htmlFor={inputId} className="sr-only">
        Your answer
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id={inputId}
          ref={inputRef}
          value={value}
          autoComplete="off"
          placeholder="Type your answer"
          onChange={(e) => setValue(e.target.value)}
        />
        <Button type="submit" disabled={!value.trim()}>
          Check
        </Button>
      </div>
      <Feedback result={result} />
      {result && !result.correct && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="mt-2"
          onClick={() => {
            setValue("");
            setResult(null);
            onResult(null);
            // The "Try again" button disappears, so send keyboard focus back to the answer box.
            inputRef.current?.focus();
          }}
        >
          <RotateCcw aria-hidden="true" /> Try again
        </Button>
      )}
    </form>
  );
}

/**
 * A finished lesson's quiz, opened again (Brief #26): every question shows its right answer and the why,
 * read-only. Nothing is saved: finishing needs every answer right, so the right answers ARE the learner's.
 * Plain text, not disabled controls, so screen readers hear the answer, not "checked, disabled".
 */
function DoneQuestion({ q }: { q: QuizQuestion }) {
  const right = q.type === "choice" ? q.options.find((o) => o.correct) : undefined;
  const answer = q.type === "choice" ? right?.text ?? "" : q.answers[0] ?? "";
  const why = q.type === "choice" ? right?.why ?? "" : q.explanation;
  return (
    <>
      {q.type === "choice" ? (
        <ul aria-label="Answer options" className="mt-3 grid gap-2">
          {q.options.map((o) => (
            <li
              key={o.id}
              className={cn(
                "flex min-h-11 items-center gap-2 rounded-md border-[1.5px] px-4 py-3 font-semibold",
                o.correct ? "border-success bg-success-soft" : "border-border bg-card text-muted-foreground"
              )}
            >
              {o.correct && <CheckCircle2 aria-hidden="true" className="size-5 shrink-0 text-success" />}
              <span>{o.text}</span>
              {o.correct && <span className="sr-only"> (your answer, right)</span>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 flex min-h-11 items-center rounded-md border-[1.5px] border-success bg-success-soft px-4 font-semibold">
          <span className="mr-1 font-normal">Right answer:</span>
          {answer}
        </p>
      )}
      <div className="mt-3 flex gap-2 rounded-md border-[1.5px] border-success bg-success-soft p-3 text-base">
        <CheckCircle2 aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-success" />
        <p>
          <strong className="text-success">Right. </strong>
          {why}
        </p>
      </div>
    </>
  );
}

/** lesson: the lesson number. Getting every question right marks it done on this device. */
export function Quiz({ questions, lesson, title = "Quick check", completeText }: { questions: QuizQuestion[]; lesson?: number; title?: string; completeText?: string }) {
  const [results, setResults] = React.useState<Record<string, boolean>>({});
  const [round, setRound] = React.useState(0); // bump to reset everything
  // A lesson finished before this visit opens its quiz in a done state; "Try the quiz again" gives a
  // fresh quiz for this view only (lessons-done keeps the lesson; a redo earns no XP, as before).
  const doneAtLoad = useDoneAtLoad(lesson);
  const [retake, setRetake] = React.useState(false);
  const review = !!doneAtLoad && !retake;
  const firstRef = React.useRef<HTMLOListElement>(null);
  const correct = Object.values(results).filter(Boolean).length;
  const total = questions.length;
  const allRight = total > 0 && correct === total;

  React.useEffect(() => {
    if (allRight && lesson !== undefined) {
      window.dispatchEvent(new CustomEvent(LESSON_END_START, { detail: { lesson } }));
      markLessonDone(lesson);
      // A full quiz (first time or a redo) is a day-streak day. No XP for a redo.
      emitReward({ kind: "quiz", lesson });
      // Rewards are saved by now (the engine handles events as they fire): open the lesson-end sheet.
      window.dispatchEvent(new CustomEvent(LESSON_END_EVENT, { detail: { lesson } }));
    }
  }, [allRight, lesson]);

  const record = (id: string) => (r: Result | null) =>
    setResults((prev) => {
      const next = { ...prev };
      if (r) next[id] = r.correct;
      else delete next[id];
      return next;
    });

  return (
    <section aria-labelledby="quiz-title">
      {/* With JavaScript off there's no shuffle, so show the options in their normal order. */}
      <noscript dangerouslySetInnerHTML={{ __html: "<style>.quiz-options{visibility:visible!important}</style>" }} />
      <h2 id="quiz-title" tabIndex={-1} className="scroll-mt-20 text-[21px] font-bold leading-7">{title}</h2>
      <p className="mt-1 text-muted-foreground">
        {total} questions. No timer, no lives. Retry as often as you like.
      </p>
      <div className="mt-3 flex items-center gap-3">
        <Progress value={((review ? total : correct) / total) * 100} label="Questions answered correctly" />
        <span className="shrink-0 text-sm font-semibold tabular-nums">
          {review ? total : correct}/{total} right
        </span>
      </div>

      {review && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <p className="font-semibold">You got all {total} right. Here are your answers.</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setRetake(true);
              setResults({});
              setRound((r) => r + 1);
              // The button goes away: move focus to the fresh quiz's first question.
              requestAnimationFrame(() => firstRef.current?.querySelector<HTMLElement>("button, input")?.focus());
            }}
          >
            <RotateCcw aria-hidden="true" /> Try the quiz again
          </Button>
        </div>
      )}

      <ol key={round} ref={firstRef} className="mt-5 grid gap-4">
        {questions.map((q, i) => (
          <li key={q.id} className="rounded-lg border bg-card p-4 shadow-card sm:p-6">
            <p className="font-semibold">
              <span className="text-muted-foreground">{i + 1}. </span>
              {q.question}
            </p>
            {review ? (
              <DoneQuestion q={q} />
            ) : q.type === "choice" ? (
              <ChoiceQ q={q} onResult={record(q.id)} />
            ) : (
              <TextQ q={q} onResult={record(q.id)} />
            )}
          </li>
        ))}
      </ol>

      <div aria-live="polite" className="mt-4 flex flex-wrap items-center gap-3">
        {correct === total && total > 0 && (
          <p className="rounded-md bg-success-soft px-4 py-2 font-bold text-foreground ring-[1.5px] ring-success">
            {completeText ?? `All ${total} right — lesson complete!`}
          </p>
        )}
        {Object.keys(results).length > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setResults({});
              setRound((r) => r + 1);
            }}
          >
            <RotateCcw aria-hidden="true" /> Reset quiz
          </Button>
        )}
      </div>
    </section>
  );
}
