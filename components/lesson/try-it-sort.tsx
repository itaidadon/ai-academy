"use client";

import * as React from "react";
import { Check, FlaskConical, RotateCcw, Sparkles } from "lucide-react";
import type { TryIt } from "@/lib/lessons";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

/**
 * "Try it" sorting game. Tap a bin button on each card.
 * Feedback appears straight away; learners can change any answer at any time.
 */
export function TryItSort({ tryIt, place = "try" }: { tryIt: TryIt; place?: "try" | "breaks" }) {
  const titleId = React.useId();
  const title = tryIt.title || (place === "try" ? "Try it" : "Break it");
  const Icon = place === "try" ? Sparkles : FlaskConical;
  const [choices, setChoices] = React.useState<Record<string, string>>({});
  const sorted = Object.keys(choices).length;
  const total = tryIt.items.length;
  const right = tryIt.items.filter((it) => choices[it.id] === it.answer).length;
  const done = sorted === total;
  const binLabel = (key: string) => tryIt.bins.find((b) => b.key === key)?.label ?? key;

  return (
    <section
      aria-labelledby={titleId}
      className={cn("rounded-lg border-[1.5px] p-4 sm:p-6", place === "try" ? "border-line-strong bg-card shadow-card" : "border-retry bg-retry-soft")}
    >
      <div className="flex items-center gap-2">
        <Icon aria-hidden="true" className={cn("size-5", place === "try" ? "text-primary" : "text-retry")} />
        <h2 id={titleId} className="text-[21px] font-bold leading-7">{title}</h2>
      </div>
      <p className="mt-2 max-w-[var(--measure)]">{tryIt.prompt}</p>

      <div className="mt-4 flex items-center gap-3">
        <Progress value={(sorted / total) * 100} label="Cards sorted" />
        <span className="shrink-0 text-sm font-semibold tabular-nums">
          {sorted}/{total} sorted
        </span>
      </div>

      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {tryIt.items.map((item) => {
          const chosen = choices[item.id];
          const isRight = chosen === item.answer;
          return (
            <li
              key={item.id}
              className={cn(
                "flex flex-col rounded-md border-[1.5px] border-border bg-surface-raised p-3 transition-colors",
                chosen && (isRight ? "border-success" : "border-retry")
              )}
            >
              <p className="font-semibold">{item.text}</p>
              <div role="group" aria-label={`Sort: ${item.text}`} className={cn("mt-3 grid gap-2", tryIt.bins.length === 2 ? "grid-cols-2" : "grid-cols-1")}>
                {tryIt.bins.map((bin) => {
                  const selected = chosen === bin.key;
                  return (
                    <Button
                      key={bin.key}
                      type="button"
                      size="sm"
                      variant="outline"
                      aria-pressed={selected}
                      onClick={() => setChoices((c) => ({ ...c, [item.id]: bin.key }))}
                      className={cn("h-auto whitespace-normal px-3 py-1.5 text-center leading-tight", selected && "border-primary bg-brand-soft hover:bg-brand-soft")}
                    >
                      {selected && <Check aria-hidden="true" className="text-primary" />}
                      {bin.label}
                    </Button>
                  );
                })}
              </div>
              <div aria-live="polite">
                {chosen && (
                  <p className={cn("mt-3 rounded-sm p-2 text-sm", isRight ? "bg-success-soft" : "bg-retry-soft")}>
                    <strong className={isRight ? "text-success" : "text-retry"}>
                      {isRight ? "Nice! " : `Hmm, it's more "${binLabel(item.answer)}". `}
                    </strong>
                    {item.why}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <div aria-live="polite" className="mt-4 flex flex-wrap items-center gap-3">
        {done && (
          <p className="flex items-center gap-2 font-semibold">
            <Check aria-hidden="true" className="size-5 text-success" />
            You sorted all {total}: {right} matched. {right < total && "Change any card to explore why."}
          </p>
        )}
        {sorted > 0 && (
          <Button type="button" variant="ghost" size="sm" onClick={() => setChoices({})}>
            <RotateCcw aria-hidden="true" /> Start over
          </Button>
        )}
      </div>
    </section>
  );
}
