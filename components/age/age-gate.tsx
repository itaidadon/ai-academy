"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AGE_CHOICES, type AgeChoice } from "@/lib/age-gate";
import { answerAge, useEntryView } from "@/lib/age-client";
import { Onboarding, StopScreen, type FirstLesson } from "@/components/onboarding/onboarding";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PRODUCT_NAME } from "@/lib/brand";


/**
 * What shows before the page (lib/onboarding.ts): the first-visit intro (Brief #27), the age question
 * alone (after "Change", or when this device has saved progress but no age answer), or nothing. Until
 * the age is answered, the page content is hidden (see the inline script and the `html[data-age="ask"]`
 * rule in layout/globals.css).
 */
export function AgeGate({ firstLesson }: { firstLesson: FirstLesson }) {
  const pathname = usePathname();
  const view = useEntryView(pathname);
  // Under 13 on this page: the stop screen. Leaving the page and coming back asks again (nothing kept).
  const [stoppedAt, setStoppedAt] = React.useState<string | null>(null);
  const showing = view === "intro" || view === "age";

  // Keep the "hide the page" switch in step with the answer.
  React.useEffect(() => {
    if (view === "unknown") return;
    document.documentElement.dataset.age = showing ? "ask" : "ok";
  }, [showing, view]);

  if (!showing) return null;
  const stop = () => setStoppedAt(pathname);
  // The intro, the age question and the stop screen are the page's main content while they show (the page's own
  // <main> is hidden then), so they sit in a <main> landmark of their own; the layout's second skip link points here
  // (audit Dec 8: axe landmark-one-main). Keyed by page, so each page starts on its own title.
  return (
    <main id="gate-main" tabIndex={-1} className="outline-none">
      {stoppedAt === pathname ? (
        <StopScreen />
      ) : view === "intro" ? (
        <Onboarding key={pathname} firstLesson={firstLesson} onUnder13={stop} />
      ) : (
        <GateBody key={pathname} onUnder13={stop} />
      )}
    </main>
  );
}

function GateBody({ onUnder13 }: { onUnder13: () => void }) {
  return (
    <div className="mx-auto max-w-[30rem] px-[var(--space-page)] pb-20 pt-6 sm:px-8 sm:pt-12">
      <Question onUnder13={onUnder13} />
      <p className="mt-6 text-center text-sm text-muted-foreground">No account, no email, no ads.</p>
    </div>
  );
}

function useFocusOnMount() {
  const ref = React.useRef<HTMLHeadingElement>(null);
  React.useEffect(() => ref.current?.focus(), []);
  return ref;
}

function Question({ onUnder13 }: { onUnder13: () => void }) {
  const [choice, setChoice] = React.useState<AgeChoice | null>(null);
  const [hint, setHint] = React.useState(false);
  const name = React.useId();
  const heading = useFocusOnMount();

  return (
    <section aria-labelledby="age-title" className="rounded-lg border bg-card p-5 shadow-raised sm:p-6">
      <h1 id="age-title" ref={heading} tabIndex={-1} className="text-2xl font-extrabold">
        Welcome! How old are you?
      </h1>
      <p className="mt-2 text-muted-foreground">
        {PRODUCT_NAME} is for people aged 13 and older.
      </p>
      <p className="mt-1 flex flex-wrap gap-x-4">
        <Link href="/about" className="inline-flex min-h-11 items-center font-bold text-brand-ink underline underline-offset-4 hover:no-underline">
          What is {PRODUCT_NAME}?
        </Link>
        <Link href="/privacy" className="inline-flex min-h-11 items-center font-bold text-brand-ink underline underline-offset-4 hover:no-underline">
          Privacy
        </Link>
      </p>
      <form
        className="mt-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!choice) return setHint(true);
          // Under 13: everything the app saved on this device is deleted, then the stop screen shows.
          const d = answerAge(choice);
          if (!d.ok) onUnder13();
        }}
      >
        <fieldset>
          <legend className="mb-2 text-sm font-bold text-muted-foreground">Your age: pick one</legend>
          <div className="grid gap-2">
            {AGE_CHOICES.map((c) => (
              <label
                key={c.value}
                className={cn(
                  "flex min-h-12 cursor-pointer items-center gap-3 rounded-md border-[1.5px] border-line-strong bg-card px-4 py-2 font-semibold transition-colors hover:bg-surface-raised has-[:focus-visible]:shadow-[var(--ring-focus)]",
                  choice === c.value && "border-primary bg-brand-soft hover:bg-brand-soft"
                )}
              >
                <input
                  type="radio"
                  name={name}
                  value={c.value}
                  checked={choice === c.value}
                  onChange={() => {
                    setChoice(c.value);
                    setHint(false);
                  }}
                  className="age-radio"
                />
                {c.label}
              </label>
            ))}
          </div>
        </fieldset>
        <div aria-live="polite">{hint && <p className="mt-2 text-sm font-semibold text-retry">Please pick one to continue.</p>}</div>
        <Button type="submit" className="mt-4 w-full">
          Continue
        </Button>
      </form>
    </section>
  );
}
