"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart } from "lucide-react";
import { AGE_CHOICES, isOpenPath, type AgeChoice } from "@/lib/age-gate";
import { answerAge, useAgeStatus } from "@/lib/age-client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PRODUCT_NAME } from "@/lib/brand";


/**
 * First-visit age check. Until it's answered, the page content is hidden (see the inline script
 * and the `html[data-age="ask"]` rule in layout/globals.css) and this question shows instead.
 */
export function AgeGate() {
  const status = useAgeStatus();
  const pathname = usePathname();
  const open = isOpenPath(pathname);
  const asking = status === "ask" && !open;

  // Keep the "hide the page" switch in step with the answer.
  React.useEffect(() => {
    if (status === "unknown") return;
    document.documentElement.dataset.age = asking ? "ask" : "ok";
  }, [asking, status]);

  if (!asking) return null;
  // Keyed by page: leaving the refusal screen and coming back shows the question again (nothing kept).
  return <GateBody key={pathname} />;
}

function GateBody() {
  const [refused, setRefused] = React.useState(false);
  return (
    <div className="mx-auto max-w-[30rem] px-[var(--space-page)] pb-20 pt-6 sm:px-8 sm:pt-12">
      {refused ? <Refusal /> : <Question onUnder13={() => setRefused(true)} />}
      {!refused && <p className="mt-6 text-center text-sm text-muted-foreground">No account, no email, no ads.</p>}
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
        {PRODUCT_NAME} is for people aged 13 and older. Your answer stays on this device only.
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
          // Under 13: everything the app saved on this device is deleted, then the refusal shows.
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

function Refusal() {
  const heading = useFocusOnMount();
  return (
    <section aria-labelledby="refusal-title" className="rounded-lg border bg-retry-soft p-5 shadow-card sm:p-6">
      <h1 id="refusal-title" ref={heading} tabIndex={-1} className="flex items-center gap-2 text-2xl font-extrabold">
        <Heart aria-hidden="true" className="size-6 shrink-0 text-retry" /> Thanks for telling us
      </h1>
      <p className="mt-3">
        {PRODUCT_NAME} is made for people aged 13 and older, so it isn&apos;t open to you yet. That&apos;s a rule to keep younger people
        safe online. It&apos;s not about you.
      </p>
      <p className="mt-2">We didn&apos;t save your answer or anything else about you.</p>
      <p className="mt-2">
        Curious about AI? A parent, carer or teacher can help you find things made for your age. We&apos;d love to see you here when you&apos;re 13.
      </p>
    </section>
  );
}
