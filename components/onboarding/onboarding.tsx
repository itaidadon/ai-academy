"use client";
// Brief #27: the first-visit intro. Eight short screens, then lesson 1.1 or Home.
// Copy: claude/onboarding/27-copy-v2.md v2.1 (word for word; "this app" -> PRODUCT_NAME).
// Design: design/onboarding-v2/handoff.md (v2.1). Logic, card copy and rules: lib/onboarding.ts.
// Screens 5 to 8 fit one viewport ("fit screens"); their styles are the "intro v2" block in app/globals.css.
//
// Nothing is saved until the last screen: Start lesson 1.1 / Go to Home saves the age range, and the
// nickname and avatar if picked, on this device only. Back and forward keep what was typed and picked
// (in memory, for this visit).

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen, Clock, Crown, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AvatarIcon, AVATAR_NAMES } from "@/components/me/avatars";
import { saveProfile } from "@/components/me/profile-client";
import { SwipeCards } from "@/components/onboarding/swipe-cards";
import { AGE_CHOICES, isAgeRange, readSavedAge, type AgeChoice } from "@/lib/age-gate";
import { answerAge, endReplay, useReplaying } from "@/lib/age-client";
import { AVATARS, PROFILE_KEY, readProfile, type Avatar } from "@/lib/profile";
import { INTRO_CARDS, INTRO_MAP, INTRO_STEPS, nicknameError, nicknameFromField } from "@/lib/onboarding";
import { PRODUCT_NAME } from "@/lib/brand";
import { cn } from "@/lib/utils";

export type FirstLesson = { href: string; title: string; minutes: number };

type Step = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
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
  /** The card showing on each swipe-card screen (kept on Back / forward). */
  cards5: number;
  cards6: number;
  cards8: number;
  /** A card has been moved once in this visit: "Swipe to see more" stays hidden. */
  hintSeen: boolean;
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
  return { step: 1, age, nickField: saved.nickname ?? "", nickname: saved.nickname, avatar: saved.avatar, kept: saved, cards5: 0, cards6: 0, cards8: 0, hintSeen: false };
}

/** Starts the intro from the first screen next time it shows (Replay intro, under 13, finished). */
export function resetIntroDraft() {
  draft = null;
}

// Privacy "Back to the intro" (handoff section 6): where to come back to, in memory only. Set by the age
// screen's Privacy link; cleared whenever the intro mounts or finishes. A reload forgets it.
let introReturn: { path: string } | null = null;
const returnListeners = new Set<() => void>();
function setIntroReturn(v: { path: string } | null) {
  if (introReturn === v) return;
  introReturn = v;
  returnListeners.forEach((l) => l());
}

/** Where "Back to the intro" goes (null: Privacy wasn't opened from the intro). Null on the server and first paint. */
export function useIntroReturn(): { path: string } | null {
  return React.useSyncExternalStore(
    (l) => {
      returnListeners.add(l);
      return () => returnListeners.delete(l);
    },
    () => introReturn,
    () => null
  );
}

/** "Back to the intro": the age screen again (Step 2 of 8) with nothing picked. Nickname, avatar and a replay's saved age stay untouched. */
export function backToIntro(): string | null {
  const ret = introReturn;
  if (!ret) return null;
  draft = { ...(draft ?? freshDraft()), step: 2, age: null };
  setIntroReturn(null);
  return ret.path;
}

const title = "intro-title font-display text-[30px] font-extrabold leading-[1.1] md:text-[36px] focus:outline-none";
const lead = "text-lg leading-relaxed";
const mainBtn = "min-h-12 w-full";
const helper = "text-center text-[15px] text-muted-foreground";

export function Onboarding({ firstLesson, onUnder13 }: { firstLesson: FirstLesson; onUnder13: () => void }) {
  const router = useRouter();
  const [d, setD] = React.useState<Draft>(() => (draft ??= freshDraft()));
  const heading = React.useRef<HTMLHeadingElement>(null);
  const root = React.useRef<HTMLDivElement>(null);
  const first = React.useRef(true);

  // The intro is showing again: a "Back to the intro" left over from Privacy is spent.
  React.useEffect(() => setIntroReturn(null), []);

  const update = (patch: Partial<Draft>) =>
    setD((cur) => {
      const next = { ...cur, ...patch };
      draft = next;
      return next;
    });

  // Focus the new title on every step (and on arrival), as the age question did.
  React.useEffect(() => {
    heading.current?.focus();
    if (!first.current) {
      window.scrollTo(0, 0);
      root.current?.scrollTo(0, 0);
    }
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
    setIntroReturn(null);
    endReplay();
    router.push(to);
    window.scrollTo(0, 0);
  }

  // Screens 5 to 8 fit one viewport (handoff section 2).
  const fit = d.step >= 5;
  const cards = (k: 5 | 6 | 8) => {
    const key = `cards${k}` as const;
    return { index: d[key], onIndex: (i: number) => update({ [key]: i, hintSeen: true } as Partial<Draft>), hintSeen: d.hintSeen };
  };
  return (
    <div
      ref={root}
      className={cn(
        "mx-auto w-full",
        fit ? "intro-fit max-w-[480px] md:max-w-[760px]" : "px-5 pb-20 pt-4 md:pt-10",
        fit || (d.step === 1 || d.step === 4 ? "max-w-[480px] md:max-w-[528px]" : "max-w-[480px]")
      )}
    >
      <IntroNav step={d.step} showBack={d.step > 1 || replaying} onBack={back} />
      <div key={d.step} className={cn("intro-fade", fit ? "intro-fit-body" : "mt-4 flex flex-col gap-4")}>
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
        {d.step === 5 && <HowItWorks heading={heading} cards={cards(5)} onContinue={next} />}
        {d.step === 6 && <Rewards heading={heading} cards={cards(6)} onContinue={next} />}
        {d.step === 7 && <WhatsFree heading={heading} onContinue={next} />}
        {d.step === 8 && <FindYourWay heading={heading} cards={cards(8)} lesson={firstLesson} onLesson={() => finish(firstLesson.href)} onHome={() => finish("/")} />}
      </div>
    </div>
  );
}

/** Back (screens 2 to 8, and screen 1 during a replay) on the left, progress dots on the right. The dots are read as "Step n of 8". */
function IntroNav({ step, showBack, onBack }: { step: Step; showBack: boolean; onBack: () => void }) {
  return (
    <div className="intro-nav flex min-h-11 items-center justify-between">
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
      <p className={lead}>{PRODUCT_NAME} teaches how AI works, with short interactive lessons. It&apos;s for anyone aged 13 and older.</p>
      <div className="mt-1 flex flex-col gap-2.5">
        <Button className={mainBtn} onClick={onStart}>
          Start
        </Button>
      </div>
      <p className={helper}>Takes about 2 minutes. No account, no email, no ads.</p>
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
      <p className={lead}>{PRODUCT_NAME} is for people aged 13 and older.</p>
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
          // Privacy shows "Back to the intro" only when opened from here (memory only, handoff section 6).
          onClick={() => setIntroReturn({ path: window.location.pathname + window.location.search })}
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

type Cards = { index: number; onIndex: (i: number) => void; hintSeen: boolean };

function HowItWorks({ heading, cards, onContinue }: H & { cards: Cards; onContinue: () => void }) {
  return (
    <>
      <Title heading={heading}>How it works</Title>
      <p className="fit-lead">You learn by doing, a few minutes at a time.</p>
      <SwipeCards label="How it works" cards={INTRO_CARDS[5]} {...cards} />
      <p className="fit-under">Lessons open in order: finish one to open the next.</p>
      <div className="fit-btns">
        <Button className={mainBtn} onClick={onContinue}>
          Continue
        </Button>
      </div>
    </>
  );
}

function Rewards({ heading, cards, onContinue }: H & { cards: Cards; onContinue: () => void }) {
  return (
    <>
      <Title heading={heading}>XP, streaks and badges</Title>
      <p className="fit-lead">You earn rewards for what you finish, not for speed. Your XP and badges are never taken away.</p>
      <SwipeCards label="XP, streaks and badges" cards={INTRO_CARDS[6]} {...cards} />
      <div className="fit-btns">
        <Button className={mainBtn} onClick={onContinue}>
          Continue
        </Button>
      </div>
    </>
  );
}

function WhatsFree({ heading, onContinue }: H & { onContinue: () => void }) {
  return (
    <>
      <Title heading={heading}>What&apos;s free</Title>
      {/* Decorative: the zoomed-out course map. Hidden on short screens (globals.css). */}
      <div className="intro-map" aria-hidden="true">
        <div className="map-frame fade-bottom">
          <div className="sc-shot">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="a-top" src={INTRO_MAP.src} width={INTRO_MAP.width} height={INTRO_MAP.height} alt="" draggable={false} />
          </div>
        </div>
      </div>
      <div className="plans">
        <section className="plan">
          <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand-ink">
            <BookOpen className="size-[18px]" />
          </span>
          <p>
            <strong>Free:</strong> Units 1 to 4, completely free, plus parts of each new weekly project.
          </p>
        </section>
        <section className="plan prem">
          <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full border border-gold bg-progress-soft text-gold">
            <Crown className="size-[18px]" />
          </span>
          <p>
            <strong>Premium · free in beta:</strong> A subscription that unlocks every new weekly hands-on project in full.
          </p>
        </section>
      </div>
      <div className="fit-btns">
        <Button className={mainBtn} onClick={onContinue}>
          Continue
        </Button>
      </div>
    </>
  );
}

function FindYourWay({ heading, cards, lesson, onLesson, onHome }: H & { cards: Cards; lesson: FirstLesson; onLesson: () => void; onHome: () => void }) {
  return (
    <>
      <Title heading={heading}>Find your way around</Title>
      <p className="fit-lead">These are the main places in the app.</p>
      <SwipeCards label="Find your way around" cards={INTRO_CARDS[8]} {...cards} />
      <div className="fit-btns">
        <Button className={mainBtn} onClick={onLesson}>
          Start lesson 1.1 <ArrowRight aria-hidden="true" />
        </Button>
        <p className="lesson-meta">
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
