"use client";
// Brief #27: the first-visit intro. Seven short screens, then lesson 1.1 or Home.
// Copy: claude/onboarding/27-copy.md (word for word; "this app" -> PRODUCT_NAME).
// Design: claude/design/27-onboarding-handoff.md. Logic and rules: lib/onboarding.ts.
//
// Nothing is saved until the last screen: Start lesson 1.1 / Go to Home saves the age range, and the
// nickname and avatar if picked, on this device only. Back and forward keep what was typed and picked
// (in memory, for this visit).

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen, Clock, Crown, Diamond, Heart, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AvatarIcon, AVATAR_NAMES } from "@/components/me/avatars";
import { saveProfile } from "@/components/me/profile-client";
import { Flame2 } from "@/components/rewards/flame";
import { Medallion } from "@/components/rewards/medallion";
import { AGE_CHOICES, isAgeRange, readSavedAge, type AgeChoice } from "@/lib/age-gate";
import { answerAge, endReplay, useReplaying } from "@/lib/age-client";
import { AVATARS, PROFILE_KEY, readProfile, type Avatar } from "@/lib/profile";
import { INTRO_STEPS, nicknameError, nicknameFromField } from "@/lib/onboarding";
import { PRODUCT_NAME } from "@/lib/brand";
import { cn } from "@/lib/utils";

export type FirstLesson = { href: string; title: string; minutes: number };

type Step = 1 | 2 | 3 | 4 | 5 | 6 | 7;
type Draft = {
  step: Step;
  age: AgeChoice | null;
  /** Exactly what's in the nickname field (kept on Back / forward, even if it isn't valid). */
  nickField: string;
  /** The nickname taken by Continue (undefined = no name). */
  nickname?: string;
  avatar?: Avatar;
  /** What was saved before a replay: Skip keeps it. */
  kept: { nickname?: string; avatar?: Avatar };
};

// In memory for this visit, so following the privacy link and coming back resumes where you were.
let draft: Draft | null = null;

function freshDraft(): Draft {
  // A replay starts from what's saved; a first visit starts empty.
  let saved: { nickname?: string; avatar?: Avatar } = {};
  let age: AgeChoice | null = null;
  try {
    saved = readProfile(window.localStorage.getItem(PROFILE_KEY));
    const a = readSavedAge(window.localStorage);
    age = a && isAgeRange(a) ? a : null;
  } catch {
    /* storage blocked */
  }
  return { step: 1, age, nickField: saved.nickname ?? "", nickname: saved.nickname, avatar: saved.avatar, kept: saved };
}

/** Starts the intro from the first screen next time it shows (Replay intro, under 13, finished). */
export function resetIntroDraft() {
  draft = null;
}

const title = "intro-title font-display text-[30px] font-extrabold leading-[1.1] md:text-[36px] focus:outline-none";
const lead = "text-lg leading-relaxed";
const mainBtn = "min-h-12 w-full";
const helper = "text-center text-[15px] text-muted-foreground";

export function Onboarding({ firstLesson, onUnder13 }: { firstLesson: FirstLesson; onUnder13: () => void }) {
  const router = useRouter();
  const [d, setD] = React.useState<Draft>(() => (draft ??= freshDraft()));
  const heading = React.useRef<HTMLHeadingElement>(null);
  const first = React.useRef(true);

  const update = (patch: Partial<Draft>) =>
    setD((cur) => {
      const next = { ...cur, ...patch };
      draft = next;
      return next;
    });

  // Focus the new title on every step (and on arrival), as the age question did.
  React.useEffect(() => {
    heading.current?.focus();
    if (!first.current) window.scrollTo(0, 0);
    first.current = false;
  }, [d.step]);

  const replaying = useReplaying();
  const go = (step: Step) => update({ step });
  // During a replay, Back on screen 1 leaves the replay and returns to Me (nothing saved changes).
  const back = () => {
    if (d.step > 1) return go((d.step - 1) as Step);
    resetIntroDraft();
    endReplay();
    router.push("/me");
  };
  const next = () => go((d.step + 1) as Step);

  function finish(to: string) {
    if (!d.age || d.age === "under-13") return go(2);
    // Age first: once it's saved the intro is done, so the page can show.
    const r = answerAge(d.age);
    if (!r.ok) return go(2);
    saveProfile({ nickname: d.nickname, avatar: d.avatar });
    resetIntroDraft();
    endReplay();
    router.push(to);
    window.scrollTo(0, 0);
  }

  const wide = d.step >= 5;
  return (
    <div className={cn("mx-auto w-full px-5 pb-20 pt-4 md:pt-10", wide ? "max-w-[480px] md:max-w-[760px]" : d.step === 1 || d.step === 4 ? "max-w-[480px] md:max-w-[528px]" : "max-w-[480px]")}>
      <IntroNav step={d.step} showBack={d.step > 1 || replaying} onBack={back} />
      <div key={d.step} className="intro-fade mt-4 flex flex-col gap-4">
        {d.step === 1 && <Welcome heading={heading} onStart={next} />}
        {d.step === 2 && (
          <AgeStep
            heading={heading}
            value={d.age}
            onPick={(age) => update({ age })}
            onContinue={() => {
              if (d.age === "under-13") {
                // Nothing is saved; anything saved here before is removed (answerAge).
                answerAge("under-13");
                resetIntroDraft();
                endReplay();
                onUnder13();
              } else next();
            }}
          />
        )}
        {d.step === 3 && (
          <NicknameStep
            heading={heading}
            value={d.nickField}
            onType={(nickField) => update({ nickField })}
            onContinue={() => update({ nickname: nicknameFromField(d.nickField), step: 4 })}
            onSkip={() => update({ nickname: d.kept.nickname, step: 4 })}
          />
        )}
        {d.step === 4 && (
          <AvatarStep
            heading={heading}
            nickname={d.nickname}
            value={d.avatar}
            onPick={(avatar) => update({ avatar })}
            onContinue={next}
            onSkip={() => update({ avatar: d.kept.avatar, step: 5 })}
          />
        )}
        {d.step === 5 && <HowItWorks heading={heading} onContinue={next} />}
        {d.step === 6 && <Rewards heading={heading} onContinue={next} />}
        {d.step === 7 && <WhatsFree heading={heading} lesson={firstLesson} onLesson={() => finish(firstLesson.href)} onHome={() => finish("/")} />}
      </div>
    </div>
  );
}

/** Back (screens 2 to 7, and screen 1 during a replay) on the left, progress dots on the right. The dots are read as "Step n of 7". */
function IntroNav({ step, showBack, onBack }: { step: Step; showBack: boolean; onBack: () => void }) {
  return (
    <div className="flex min-h-11 items-center justify-between">
      {showBack ? (
        <button
          type="button"
          onClick={onBack}
          className="-ml-1.5 inline-flex min-h-11 items-center gap-1.5 rounded-md pl-1.5 pr-3 text-[15px] font-bold text-foreground hover:bg-surface-raised"
        >
          <ArrowLeft aria-hidden="true" className="size-5" />
          Back
        </button>
      ) : (
        <span />
      )}
      <p className="flex items-center gap-1.5">
        <span className="sr-only">
          Step {step} of {INTRO_STEPS}
        </span>
        {Array.from({ length: INTRO_STEPS }, (_, i) => i + 1).map((n) => (
          <i
            key={n}
            aria-hidden="true"
            className={cn(
              "intro-dot block h-2 rounded-pill border-[1.5px]",
              n < step ? "w-2 border-primary bg-primary" : n === step ? "w-6 border-primary bg-primary" : "w-2 border-line-strong"
            )}
          />
        ))}
      </p>
    </div>
  );
}

type H = { heading: React.RefObject<HTMLHeadingElement | null> };

function Title({ heading, children }: H & { children: React.ReactNode }) {
  return (
    <h1 ref={heading} tabIndex={-1} className={title}>
      {children}
    </h1>
  );
}

function Welcome({ heading, onStart }: H & { onStart: () => void }) {
  return (
    <>
      {/* 4 by 2 on phones, one row of 8 on wider screens (no lone avatar on a second row). */}
      <div aria-hidden="true" className="grid grid-cols-[repeat(4,56px)] justify-center gap-3 py-2 md:grid-cols-[repeat(8,56px)] md:justify-between md:gap-x-0">
        {AVATARS.map((a) => (
          <span key={a} className="flex size-14 items-center justify-center rounded-full border-[1.5px] border-line-strong bg-surface-sunken">
            <AvatarIcon avatar={a} size={30} />
          </span>
        ))}
      </div>
      <Title heading={heading}>Learn how AI works</Title>
      <p className={lead}>{PRODUCT_NAME} teaches how AI works, with short lessons you do, not watch. It&apos;s for anyone aged 13 and older.</p>
      <div className="mt-1 flex flex-col gap-2.5">
        <Button className={mainBtn} onClick={onStart}>
          Start
        </Button>
      </div>
      <p className={helper}>Takes about a minute. No account, no email, no ads.</p>
    </>
  );
}

function AgeStep({ heading, value, onPick, onContinue }: H & { value: AgeChoice | null; onPick: (a: AgeChoice) => void; onContinue: () => void }) {
  const [err, setErr] = React.useState(false);
  const name = React.useId();
  const errId = React.useId();
  const group = React.useRef<HTMLFieldSetElement>(null);
  return (
    <>
      <Title heading={heading}>How old are you?</Title>
      <p className={lead}>{PRODUCT_NAME} is for people aged 13 and older. Your answer stays on this device only.</p>
      <form
        noValidate
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!value) {
            setErr(true);
            group.current?.querySelector<HTMLInputElement>("input")?.focus();
            return;
          }
          onContinue();
        }}
      >
        <fieldset ref={group} aria-describedby={errId} className="m-0 min-w-0 border-0 p-0">
          <legend className="mb-2.5 p-0 text-[15px] font-bold text-muted-foreground">Your age: pick one</legend>
          <div className="flex flex-col gap-2.5">
            {AGE_CHOICES.map((c) => (
              <label
                key={c.value}
                className={cn(
                  "flex min-h-[52px] cursor-pointer items-center gap-3 rounded-md border-[1.5px] border-line-strong bg-card px-4 text-[17px] font-semibold transition-colors hover:bg-surface-raised has-[:focus-visible]:shadow-[var(--ring-focus)]",
                  value === c.value && "border-2 border-primary bg-brand-soft hover:bg-brand-soft"
                )}
              >
                <input
                  type="radio"
                  name={name}
                  value={c.value}
                  checked={value === c.value}
                  onChange={() => {
                    onPick(c.value);
                    setErr(false);
                  }}
                  className="age-radio"
                />
                {c.label}
              </label>
            ))}
          </div>
        </fieldset>
        <div id={errId} aria-live="polite">
          {err && <p className="text-[15px] font-semibold text-retry">Please pick one to continue.</p>}
        </div>
        <Link
          href="/privacy"
          className="inline-flex min-h-11 items-center self-start rounded-sm font-bold text-brand-ink underline underline-offset-4 hover:no-underline"
        >
          Privacy: what we save and why
        </Link>
        <div className="mt-1 flex flex-col gap-2.5">
          <Button type="submit" className={mainBtn}>
            Continue
          </Button>
        </div>
      </form>
    </>
  );
}

function NicknameStep({
  heading,
  value,
  onType,
  onContinue,
  onSkip,
}: H & { value: string; onType: (v: string) => void; onContinue: () => void; onSkip: () => void }) {
  const input = React.useRef<HTMLInputElement>(null);
  const err = nicknameError(value);
  return (
    <>
      <Title heading={heading}>What should we call you?</Title>
      <p className={lead}>Pick a nickname so we can say hi. It stays on this device.</p>
      <form
        noValidate
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (err) return input.current?.focus();
          onContinue();
        }}
      >
        <div className="flex flex-col gap-1.5">
          <label htmlFor="intro-nickname" className="font-bold">
            Nickname <span className="font-normal text-muted-foreground">(optional)</span>
          </label>
          <input
            ref={input}
            id="intro-nickname"
            type="text"
            value={value}
            onChange={(e) => onType(e.target.value)}
            autoComplete="off"
            spellCheck={false}
            placeholder="For example, Nova"
            aria-invalid={err ? true : undefined}
            aria-describedby="intro-nickname-hint intro-nickname-error"
            className={cn(
              "min-h-12 w-full rounded-sm border-[1.5px] bg-card px-3.5 text-base text-foreground placeholder:text-ink-faint",
              err ? "border-2 !border-retry" : "border-line-strong"
            )}
          />
          <p id="intro-nickname-hint" className="text-[15px] text-muted-foreground">
            Use a nickname, not your full name.
          </p>
          <div id="intro-nickname-error" aria-live="polite">
            {err && <p className="text-[15px] font-semibold text-retry">{err}</p>}
          </div>
        </div>
        <div className="mt-1 flex flex-col gap-2.5">
          <Button type="submit" className={mainBtn}>
            Continue
          </Button>
          <Button type="button" variant="outline" className={mainBtn} onClick={onSkip}>
            Skip
          </Button>
        </div>
        <p className={helper}>You can change it later on the Me page.</p>
      </form>
    </>
  );
}

function AvatarStep({
  heading,
  nickname,
  value,
  onPick,
  onContinue,
  onSkip,
}: H & { nickname?: string; value?: Avatar; onPick: (a: Avatar) => void; onContinue: () => void; onSkip: () => void }) {
  return (
    <>
      <Title heading={heading}>Pick an avatar</Title>
      <p className={lead}>Choose a picture to go with your nickname. You can change it later on the Me page.</p>
      <div aria-live="polite">
        {value && (
          <div className="flex min-h-[72px] items-center gap-3 rounded-lg border bg-card px-4 py-3 shadow-card">
            <span className="flex size-[52px] shrink-0 items-center justify-center rounded-full border-[3px] border-gold bg-progress-soft shadow-glow-gold">
              <AvatarIcon avatar={value} size={30} />
            </span>
            <span className="font-display text-2xl font-bold leading-tight">{nickname ? `Hi, ${nickname}` : "Hi"}</span>
          </div>
        )}
      </div>
      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className="mb-2.5 p-0 font-bold">Avatar</legend>
        <div className="grid grid-cols-[repeat(4,56px)] justify-between gap-y-3.5 md:grid-cols-[repeat(8,56px)]">
          {AVATARS.map((a) => {
            const on = value === a;
            return (
              <label
                key={a}
                className={cn(
                  "relative flex size-14 cursor-pointer items-center justify-center rounded-full bg-surface-sunken",
                  on || "has-[:focus-visible]:shadow-[var(--ring-focus)]",
                  on ? "border-[3px] border-primary shadow-[var(--ring-focus)]" : "border-[1.5px] border-line-strong"
                )}
              >
                <input
                  type="radio"
                  name="intro-avatar"
                  value={a}
                  checked={on}
                  aria-label={AVATAR_NAMES[a]}
                  onChange={() => onPick(a)}
                  className="me-radio absolute size-px opacity-0"
                />
                <AvatarIcon avatar={a} size={32} />
              </label>
            );
          })}
        </div>
      </fieldset>
      <div className="mt-1 flex flex-col gap-2.5">
        <Button className={mainBtn} onClick={onContinue}>
          Continue
        </Button>
        <Button variant="outline" className={mainBtn} onClick={onSkip}>
          Skip for now
        </Button>
      </div>
    </>
  );
}

const STEPS: [string, string][] = [
  ["Units:", "each unit is one big topic, like How AI learns."],
  ["Lessons:", "each lesson takes 5 to 8 minutes."],
  ["Try it:", "sort, guess or train something yourself."],
  ["Quiz:", "3 quick questions. Every answer is explained, and you can retry."],
];

function HowItWorks({ heading, onContinue }: H & { onContinue: () => void }) {
  return (
    <>
      <Title heading={heading}>How it works</Title>
      <p className={lead}>You learn by doing, a few minutes at a time. Lessons open in order: finish one to open the next.</p>
      <ol className="grid gap-3 md:grid-cols-2">
        {STEPS.map(([label, line], i) => (
          <li key={label} className="flex items-start gap-3.5 rounded-lg border bg-card p-4 shadow-card">
            <span
              aria-hidden="true"
              className="flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-primary bg-brand-soft font-display text-[17px] font-extrabold text-brand-ink"
            >
              {i + 1}
            </span>
            <p>
              <strong>{label}</strong> {line}
            </p>
          </li>
        ))}
      </ol>
      <div className="mt-1 flex flex-col gap-2.5">
        <Button className={mainBtn} onClick={onContinue}>
          Continue
        </Button>
      </div>
    </>
  );
}

const chip = "inline-flex min-h-9 items-center gap-1.5 rounded-pill px-3.5 text-[15px] font-bold";

function Rewards({ heading, onContinue }: H & { onContinue: () => void }) {
  return (
    <>
      <Title heading={heading}>XP, streaks and badges</Title>
      <p className={lead}>You earn rewards for what you finish, not for speed. Your XP and badges are never taken away.</p>
      <ul className="grid gap-3 md:grid-cols-3">
        <li className="flex flex-col gap-2.5 rounded-lg border bg-card p-4 shadow-card">
          {/* Sample chips: decoration only. */}
          <div aria-hidden="true" className="flex min-h-16 items-center gap-2.5">
            <span className={cn(chip, "bg-xp-soft text-xp shadow-glow-xp")}>
              <Diamond className="size-[18px]" /> +10 XP
            </span>
          </div>
          <p>
            <strong>XP:</strong> +10 XP for each lesson you finish. +25 XP for a whole unit. XP milestones unlock avatar extras and titles.
          </p>
        </li>
        <li className="flex flex-col gap-2.5 rounded-lg border bg-card p-4 shadow-card">
          <div aria-hidden="true" className="flex min-h-16 items-center gap-2.5">
            <span className={cn(chip, "bg-streak-soft text-streak shadow-glow-streak")}>
              <Flame2 size={20} /> 3
            </span>
          </div>
          <p>
            <strong>Day streak:</strong> finish a lesson on a day to count it. Missed a day? You get one free skip each week.
          </p>
        </li>
        <li className="flex flex-col gap-2.5 rounded-lg border bg-card p-4 shadow-card">
          <div aria-hidden="true" className="flex min-h-16 items-center gap-2.5">
            <Medallion earned={false} size={56} />
            <Medallion earned size={56} />
          </div>
          <p>
            <strong>Badges:</strong> they start gray. They light up when you earn them.
          </p>
        </li>
      </ul>
      <div className="mt-1 flex flex-col gap-2.5">
        <Button className={mainBtn} onClick={onContinue}>
          Continue
        </Button>
      </div>
    </>
  );
}

function WhatsFree({ heading, lesson, onLesson, onHome }: H & { lesson: FirstLesson; onLesson: () => void; onHome: () => void }) {
  return (
    <>
      <Title heading={heading}>What&apos;s free</Title>
      <p className={lead}>The lessons are free: Units 1 to 4. Premium adds weekly hands-on projects, starting with Units 5 and 6.</p>
      <div className="grid gap-3 md:grid-cols-2">
        <section className="flex flex-col gap-2 rounded-lg border-[1.5px] border-line-strong bg-card p-4">
          <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-full bg-brand-soft text-brand-ink">
            <BookOpen className="size-[18px]" />
          </span>
          <p>
            <strong>Free:</strong> Units 1 to 4. Short lessons on how AI works.
          </p>
        </section>
        <section className="flex flex-col gap-2 rounded-lg border-[1.5px] border-gold bg-progress-soft p-4">
          <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-full border border-gold bg-progress-soft text-gold">
            <Crown className="size-[18px]" />
          </span>
          <p>
            <strong>Premium · free in beta:</strong> Weekly hands-on projects, like Units 5 and 6. Physical AI projects, with a simulator or real
            boards, are coming soon.
          </p>
        </section>
      </div>
      <div role="note" className="flex items-start gap-3 rounded-md bg-xp-soft px-4 py-3.5 text-foreground">
        <Info aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-xp" />
        <p>This is the beta, so everything you see is free right now. This will change after the beta, using your feedback.</p>
      </div>
      <div className="mt-1 flex flex-col gap-2.5">
        <Button className={mainBtn} onClick={onLesson}>
          Start lesson 1.1 <ArrowRight aria-hidden="true" />
        </Button>
        <p className="flex flex-wrap items-center justify-center gap-1 text-sm font-semibold text-muted-foreground">
          {lesson.title} · <Clock aria-hidden="true" className="size-3.5" /> {lesson.minutes} min · +10 XP
        </p>
        <Button variant="outline" className={mainBtn} onClick={onHome}>
          Go to Home
        </Button>
      </div>
    </>
  );
}

/** Under 13: a kind stop. No dots, no Back, no buttons. Nothing was saved. */
export function StopScreen() {
  const heading = React.useRef<HTMLHeadingElement>(null);
  React.useEffect(() => heading.current?.focus(), []);
  return (
    <div className="mx-auto w-full max-w-[480px] px-5 pb-20 pt-4 md:pt-10">
      <section aria-labelledby="stop-title" className="flex flex-col gap-3 rounded-lg border bg-retry-soft p-5 shadow-card">
        <h1 id="stop-title" ref={heading} tabIndex={-1} className="intro-title flex items-center gap-2.5 text-[28px] font-extrabold leading-[1.1] focus:outline-none">
          <Heart aria-hidden="true" className="size-[26px] shrink-0 text-retry" /> Thanks for telling us
        </h1>
        <p>
          {PRODUCT_NAME} is for people 13 and older, so it&apos;s not open to you yet. That&apos;s a rule to keep younger people safe online.
        </p>
        <ul className="grid list-disc gap-1 pl-5 text-[15px] text-muted-foreground">
          <li>It&apos;s not about you.</li>
          <li>We didn&apos;t save your answer or anything else about you.</li>
          <li>Curious about AI? A parent, carer or teacher can help you find things for your age.</li>
          <li>We&apos;d love to see you here when you&apos;re 13.</li>
        </ul>
      </section>
    </div>
  );
}
