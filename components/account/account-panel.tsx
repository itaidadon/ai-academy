"use client";

import * as React from "react";
import Link from "next/link";
import { Heart, LogOut, RefreshCw, ShieldCheck, Trash2 } from "lucide-react";
import { AGE_CHOICES, checkAge, type AgeChoice } from "@/lib/age-gate";
import {
  deleteAccount,
  finishAge,
  retryAccount,
  retrySync,
  signInAvailable,
  signInWithGoogle,
  signOut,
  useAccount,
  type SyncStatus,
} from "@/lib/account";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Moves keyboard focus to a step's heading when the step changes, so screen readers follow along. */
function useFocusOnChange(dep: unknown) {
  const ref = React.useRef<HTMLHeadingElement>(null);
  const first = React.useRef(true);
  React.useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    ref.current?.focus();
  }, [dep]);
  return ref;
}

const box = "rounded-lg border bg-card p-5 shadow-card sm:p-6";

function GoogleButton({ disabled, onClick, children }: { disabled?: boolean; onClick?: () => void; children: React.ReactNode }) {
  return (
    <Button type="button" size="lg" onClick={onClick} disabled={disabled} className="w-full sm:w-auto">
      <svg aria-hidden="true" viewBox="0 0 24 24" className="rounded-full bg-white p-0.5">
        <path fill="#4285F4" d="M22.6 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8z" />
        <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.8c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23z" />
        <path fill="#FBBC05" d="M5.8 14.1a6.6 6.6 0 0 1 0-4.2V7.1H2.1a11 11 0 0 0 0 9.8l3.7-2.8z" />
        <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.6l3.2-3.2A11 11 0 0 0 2.1 7.1l3.7 2.8C6.7 7.3 9.1 5.4 12 5.4z" />
      </svg>
      {children}
    </Button>
  );
}

function AgeQuestion({ onAnswer, busy }: { onAnswer: (c: AgeChoice) => void; busy?: boolean }) {
  const [choice, setChoice] = React.useState<AgeChoice | null>(null);
  const [hint, setHint] = React.useState(false);
  const name = React.useId();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!choice) return setHint(true);
        onAnswer(choice);
      }}
    >
      <fieldset>
        <legend className="font-semibold">How old are you?</legend>
        <p className="mt-1 text-sm text-muted-foreground">We ask before you sign in. We only keep the age range, never your birthday.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {AGE_CHOICES.map((c) => (
            <label
              key={c.value}
              className={cn(
                "flex min-h-11 cursor-pointer items-center gap-3 rounded-md border-2 bg-card px-4 py-2 transition-colors hover:bg-muted has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
                choice === c.value && "border-primary bg-secondary"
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
                className="size-5 accent-[var(--primary)]"
              />
              {c.label}
            </label>
          ))}
        </div>
      </fieldset>
      <div aria-live="polite">{hint && <p className="mt-2 text-sm font-semibold text-retry">Please pick one to continue.</p>}</div>
      <Button type="submit" className="mt-4" disabled={busy}>
        Continue
      </Button>
    </form>
  );
}

function UnderThirteen() {
  return (
    <div className={cn(box, "bg-retry-soft")}>
      <p className="flex items-center gap-2 font-display text-lg font-bold">
        <Heart aria-hidden="true" className="size-5 text-retry" /> Thanks for telling us
      </p>
      <p className="mt-2">
        Accounts are for people aged 13 and older, so we can&apos;t make one for you. That&apos;s a rule to keep younger people safe
        online, not a judgment about you.
      </p>
      <p className="mt-2">We didn&apos;t save your answer or anything else about you.</p>
      <p className="mt-2">
        You can still try every lesson without an account. If you want, ask a parent or carer to explore it with you.
      </p>
      <Button asChild className="mt-4">
        <Link href="/">Go to the lessons</Link>
      </Button>
    </div>
  );
}

function SignedOut({ message, refused }: { message?: string; refused?: boolean }) {
  const [step, setStep] = React.useState<"age" | "under-13" | "sign-in">(refused ? "under-13" : "age");
  const [age, setAge] = React.useState<AgeChoice | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const heading = useFocusOnChange(step);

  if (step === "under-13") {
    return (
      <>
        <h2 ref={heading} tabIndex={-1} className="sr-only">You can&apos;t make an account yet</h2>
        <UnderThirteen />
      </>
    );
  }

  return (
    <div className={box}>
      {message && <p className="mb-4 rounded-md bg-secondary p-3 text-secondary-foreground" role="status">{message}</p>}
      {step === "age" ? (
        <>
          <h2 ref={heading} tabIndex={-1} className="text-lg font-bold">Step 1 of 2: your age</h2>
          <div className="mt-3">
            <AgeQuestion
              onAnswer={(c) => {
                // Under 13: show the refusal. Nothing is stored — the answer lives only on this screen.
                if (!checkAge(c).ok) return setStep("under-13");
                setAge(c);
                setStep("sign-in");
              }}
            />
          </div>
        </>
      ) : (
        <>
          <h2 ref={heading} tabIndex={-1} className="text-lg font-bold">Step 2 of 2: sign in</h2>
          <p className="mt-2">
            We&apos;ll keep your email, your age range and your progress, so you can pick up on any device.{" "}
            <Link href="/privacy" className="font-semibold text-primary underline underline-offset-4 hover:no-underline">
              What we store
            </Link>
          </p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <GoogleButton
              disabled={busy}
              onClick={async () => {
                if (!age) return setStep("age");
                setBusy(true);
                setError(null);
                const err = await signInWithGoogle(age);
                if (err) {
                  setError(err);
                  setBusy(false);
                }
              }}
            >
              {busy ? "Opening Google…" : "Sign in with Google"}
            </GoogleButton>
            <Button type="button" variant="ghost" onClick={() => setStep("age")}>
              Change my age
            </Button>
          </div>
          <div aria-live="polite">{error && <p className="mt-3 font-semibold text-retry">{error}</p>}</div>
        </>
      )}
    </div>
  );
}

function NeedsAge({ email }: { email: string }) {
  const [result, setResult] = React.useState<"under-13" | "error" | null>(null);
  const [busy, setBusy] = React.useState(false);
  if (result === "under-13") return <UnderThirteen />;
  return (
    <div className={box}>
      <h2 className="text-lg font-bold">One more thing</h2>
      <p className="mt-2">You&apos;re signed in as {email}. Before we save anything, please tell us your age range.</p>
      <div className="mt-4">
        <AgeQuestion
          busy={busy}
          onAnswer={async (c) => {
            setBusy(true);
            const r = await finishAge(c);
            setBusy(false);
            if (r !== "ok") setResult(r);
          }}
        />
      </div>
      <div aria-live="polite">{result === "error" && <p className="mt-3 font-semibold text-retry">Something went wrong. Please try again.</p>}</div>
    </div>
  );
}

const SYNC_TEXT: Record<SyncStatus, string> = {
  idle: "Getting ready to save…",
  syncing: "Saving your progress…",
  synced: "Your progress is saved to your account.",
  offline: "Can't reach your account right now. Your progress is safe in this browser and will be saved when you're back online.",
};

const AGE_TEXT: Record<string, string> = { "13-15": "13 to 15", "16-17": "16 to 17", "18+": "18 or older" };

function SignedIn({ email, ageRange, sync }: { email: string; ageRange: string; sync: SyncStatus }) {
  const [confirming, setConfirming] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const confirmHeading = useFocusOnChange(confirming);

  return (
    <div className="grid gap-4">
      <div className={box}>
        <h2 className="text-lg font-bold">You&apos;re signed in</h2>
        <dl className="mt-3 grid gap-1 sm:grid-cols-[auto_1fr] sm:gap-x-4">
          <dt className="text-muted-foreground">Email</dt>
          <dd className="break-all font-semibold">{email}</dd>
          <dt className="text-muted-foreground">Age range</dt>
          <dd className="font-semibold">{AGE_TEXT[ageRange] ?? ageRange}</dd>
        </dl>
        <p className="mt-4 flex items-start gap-2" role="status">
          <ShieldCheck aria-hidden="true" className="mt-1 size-5 shrink-0 text-success" />
          {SYNC_TEXT[sync]}
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          {sync === "offline" && (
            <Button type="button" variant="outline" onClick={retrySync}>
              <RefreshCw aria-hidden="true" /> Try again
            </Button>
          )}
          <Button type="button" variant="outline" onClick={() => void signOut()}>
            <LogOut aria-hidden="true" /> Sign out
          </Button>
        </div>
      </div>

      <div className={box}>
        <h2 className="text-lg font-bold">Delete my account</h2>
        {!confirming ? (
          <>
            <p className="mt-2">This deletes your account, your age range and all your saved progress. It can&apos;t be undone.</p>
            <Button type="button" variant="outline" className="mt-4" onClick={() => setConfirming(true)}>
              <Trash2 aria-hidden="true" /> Delete my account
            </Button>
          </>
        ) : (
          <>
            <h3 ref={confirmHeading} tabIndex={-1} className="mt-2 font-semibold">
              Are you sure? Everything will be deleted, also from this browser.
            </h3>
            <div className="mt-4 flex flex-wrap gap-3">
              <Button
                type="button"
                disabled={busy}
                className="bg-retry text-white hover:bg-retry/90"
                onClick={async () => {
                  setBusy(true);
                  setError(null);
                  const ok = await deleteAccount();
                  if (!ok) {
                    setError("We couldn't delete your account just now. Please try again, or email us (see the privacy page).");
                    setBusy(false);
                  }
                }}
              >
                {busy ? "Deleting…" : "Yes, delete everything"}
              </Button>
              <Button type="button" variant="ghost" disabled={busy} onClick={() => setConfirming(false)}>
                Cancel
              </Button>
            </div>
          </>
        )}
        <div aria-live="polite">{error && <p className="mt-3 font-semibold text-retry">{error}</p>}</div>
      </div>
    </div>
  );
}

export function AccountPanel() {
  const a = useAccount();

  if (a.status === "unavailable" || !signInAvailable) {
    return (
      <div className={box}>
        <h2 className="text-lg font-bold">Sign-in isn&apos;t available yet</h2>
        <p className="mt-2">
          We&apos;re still setting it up. You don&apos;t need an account: every lesson and project works without one, and your progress
          is saved in this browser.
        </p>
        <div className="mt-4">
          <GoogleButton disabled>Sign in with Google (not available yet)</GoogleButton>
        </div>
        <Button asChild variant="link" className="mt-3 px-0">
          <Link href="/">Back to the lessons</Link>
        </Button>
      </div>
    );
  }
  if (a.status === "loading") {
    return (
      <p className={box} role="status">
        Checking if you&apos;re signed in…
      </p>
    );
  }
  if (a.status === "error") {
    return (
      <div className={box}>
        <p className="font-semibold" role="status">{a.message}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button type="button" onClick={() => void retryAccount()}>
            <RefreshCw aria-hidden="true" /> Try again
          </Button>
          <Button type="button" variant="outline" onClick={() => void signOut()}>
            <LogOut aria-hidden="true" /> Sign out
          </Button>
        </div>
      </div>
    );
  }
  if (a.status === "needs-age") return <NeedsAge email={a.email} />;
  if (a.status === "signed-in") return <SignedIn email={a.email} ageRange={a.ageRange} sync={a.sync} />;
  return <SignedOut message={a.message} refused={a.refusedUnder13} />;
}
