"use client";

import * as React from "react";
import Link from "next/link";
import { BookOpen, Check, Lock, RotateCcw, Trophy } from "lucide-react";
import { AVATAR_NAMES } from "@/components/me/avatars";
import { AvatarWithExtras, oneExtra } from "@/components/me/avatar-extras";
import { readCurrentWear, saveWear, useWear } from "@/components/me/wear-client";
import { MILESTONES, extraUnlocked, isWorn, shownWear, titleHint, titleName, titleState, toggleExtra } from "@/lib/milestones";
import { saveProfile, setMotionReduced, useMotionReduced, useProfile } from "@/components/me/profile-client";
import { ThemePicker } from "@/components/theme/theme-switch";
import { ClearDeviceButton } from "@/components/age/clear-device-button";
import { RemindersSection } from "@/components/native/reminders-section";
import { ProgressRing } from "@/components/rewards/progress-ring";
import { Flame2 } from "@/components/rewards/flame";
import { ageLabel } from "@/lib/age-gate";
import { changeAge, startReplay, useAgeStatus } from "@/lib/age-client";
import { resetIntroDraft } from "@/components/onboarding/onboarding";
import { useDoneLessons } from "@/lib/progress-client";
import { useNow, useRewards } from "@/lib/rewards-client";
import { earnedBadges, localIsoDate, totalPoints } from "@/lib/rewards";
import { EMPTY_STREAK, STEADY_WEEK, viewStreak } from "@/lib/streak";
import { AVATARS, cleanNickname } from "@/lib/profile";
import { cn } from "@/lib/utils";

const card = "flex flex-col gap-3 rounded-lg border bg-card p-4 shadow-card";
const h2 = "font-display text-[21px] font-bold leading-7";

/** The Me page (Brief #21): nickname and avatar, theme and motion, progress at a glance, and this device's data. */
export function MePage({ badgeIds, maxXp, vaultLessons }: { badgeIds: string[]; maxXp: number; vaultLessons: number[] }) {
  const profile = useProfile();
  const nickname = profile?.nickname;
  const worn = shownWear(useWear() ?? {}, useRewards());
  const title = titleName(worn.title);
  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-center gap-3">
        {/* Brief #28 §3: no automatic gold. No ring worn: the teal "Orbit" frame + shadow. A ring worn: exactly that. */}
        <span data-me-avatar className={cn("inline-flex shrink-0 rounded-full", !worn.ring && "shadow-raised")}>
          <AvatarWithExtras avatar={profile?.avatar} worn={worn} size={64} frame={!worn.ring} />
        </span>
        <div>
          <h1 className="text-[28px] font-extrabold leading-9">{nickname ? `Hi, ${nickname}` : "Me"}</h1>
          {title ? (
            <p data-me-title className="text-[15px] font-bold text-brand-ink">{title}</p>
          ) : (
            <p className="text-muted-foreground">Your profile lives on this device.</p>
          )}
        </div>
      </header>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <div className="flex flex-col gap-5">
          <section aria-labelledby="me-you" className={card}>
            <h2 id="me-you" className={h2}>You</h2>
            <NicknameField saved={nickname} ready={profile !== null} />
            <AvatarPicker />
            <ExtrasPicker />
            <TitlePicker />
            <ReplayIntro />
          </section>

          <section aria-labelledby="me-app" className={card}>
            <h2 id="me-app" className={h2}>Appearance</h2>
            <ThemePicker />
            <MotionSwitch />
          </section>

          {/* iPhone app only (Brief #36): the "Lesson reminders" switch. Renders nothing on the website. */}
          <RemindersSection card={card} h2={h2} />
        </div>

        <div className="flex flex-col gap-5">
          <section aria-labelledby="me-progress" className={card}>
            <h2 id="me-progress" className={h2}>Progress at a glance</h2>
            <Rings badgeIds={badgeIds} maxXp={maxXp} />
            <div className="grid grid-cols-2 gap-2">
              <Link href="/builds" className="flex min-h-12 items-center justify-center gap-1.5 rounded-md border-[1.5px] border-line-strong px-2 text-center font-bold text-foreground no-underline hover:bg-surface-raised">
                <Trophy aria-hidden="true" className="size-4 shrink-0" /> My builds
              </Link>
              <VaultLink vaultLessons={vaultLessons} />
            </div>
          </section>

          {/* Reserved (after Dec 16, not built yet): an "Account" section goes here, between Progress and
              Your data, for sign-in, Plan and a Parent link. No placeholder UI until then. */}

          <section aria-labelledby="me-data" className={card}>
            <h2 id="me-data" className={h2}>Your data</h2>
            <AgeRow />
            <div>
              <p className="font-bold">Saved on this device only</p>
              <ul className="mt-1.5 list-disc pl-5 text-[15px] leading-6">
                <li>Your age range</li>
                <li>Lessons done</li>
                <li>XP, badges and streak</li>
                <li>Your scam detector work</li>
                <li>Theme, motion and unit list choices</li>
                <li>Your nickname and avatar</li>
                <li>The avatar extras and title you wear</li>
              </ul>
              <p className="mt-1 text-sm text-muted-foreground">Nothing is sent to us. Another device starts fresh.</p>
            </div>
            <ClearDeviceButton tone="plum" />
            <p className="text-sm text-muted-foreground">Asks first. It removes everything in the list above from this device.</p>
            <Link href="/privacy" className="inline-flex min-h-11 items-center self-start rounded-sm font-bold text-brand-ink underline underline-offset-4 hover:no-underline">
              Privacy: what we save and why
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}

/** Nickname: saved as you type when it's valid; blank removes it. */
function NicknameField({ saved, ready }: { saved: string | undefined; ready: boolean }) {
  const [text, setText] = React.useState<string | null>(null);
  const value = text ?? saved ?? "";
  const bad = value.trim() !== "" && cleanNickname(value) === null;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor="me-nickname" className="font-bold">
        Nickname <span className="font-normal text-muted-foreground">(optional)</span>
      </label>
      <input
        id="me-nickname"
        value={value}
        maxLength={20}
        disabled={!ready}
        autoComplete="off"
        spellCheck={false}
        aria-invalid={bad || undefined}
        aria-describedby={bad ? "me-nickname-hint me-nickname-error" : "me-nickname-hint"}
        onChange={(e) => {
          const v = e.target.value;
          setText(v);
          const n = cleanNickname(v);
          if (v.trim() === "" || n) saveProfile({ ...readCurrent(), nickname: n ?? undefined });
        }}
        onBlur={() => setText(null)}
        className={cn("min-h-12 w-full rounded-md border-[1.5px] bg-surface-sunken px-3 text-base text-foreground", bad ? "border-retry" : "border-line-strong")}
      />
      <p id="me-nickname-hint" className="text-sm text-muted-foreground">
        Not your real name. We use it to say hi, like &ldquo;Hi, Nova&rdquo;. It stays on this device.
      </p>
      {bad && (
        <p id="me-nickname-error" className="text-sm font-semibold text-retry">
          Use letters, numbers and spaces only. This one isn&apos;t saved.
        </p>
      )}
    </div>
  );
}

// The latest saved profile (read fresh, so typing never undoes an avatar pick made in another tab).
function readCurrent() {
  try {
    return JSON.parse(window.localStorage.getItem("ai-academy:profile:v1") ?? "{}") as { nickname?: string; avatar?: (typeof AVATARS)[number] };
  } catch {
    return {};
  }
}

/** Avatar: a real radio group of the 8 drawings (arrow keys move and pick). */
function AvatarPicker() {
  const profile = useProfile();
  const picked = profile?.avatar;
  return (
    <fieldset className="m-0 border-0 p-0">
      <legend className="mb-2 font-bold">Avatar</legend>
      <div className="grid max-w-[296px] grid-cols-4 justify-items-center gap-3">
        {AVATARS.map((a) => {
          const on = picked === a;
          return (
            <label
              key={a}
              className={cn(
                "relative flex size-14 cursor-pointer items-center justify-center justify-self-center rounded-full",
                // Picked: a 3px brand ring + a brand outline, never gold (Brief #28, QA L8). Keyboard focus
                // keeps the standard two-tone focus ring, so focus and the pick look different.
                on && "shadow-[0_0_0_2px_var(--surface),0_0_0_4px_var(--brand)]",
                "has-[:focus-visible]:shadow-[var(--ring-focus)]"
              )}
            >
              <input
                type="radio"
                name="me-avatar"
                value={a}
                checked={on}
                disabled={profile === null}
                aria-label={AVATAR_NAMES[a]}
                onChange={() => saveProfile({ ...readCurrent(), avatar: a })}
                className="me-radio absolute size-px opacity-0"
              />
              <AvatarWithExtras avatar={a} size={56} selected={on} />
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Extras (Brief #28): one per XP milestone. Wear any you like, one ring at a time. Locked ones say how to get them. */
function ExtrasPicker() {
  const avatar = useProfile()?.avatar;
  const r = useRewards();
  const wear = useWear();
  const ready = r !== null && wear !== null;
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="font-bold">Extras</legend>
      <p id="me-extras-hint" className="mb-2.5 mt-0.5 text-[15px] text-muted-foreground">
        You unlock one at each XP milestone. Wear any you like. One ring at a time.
      </p>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 sm:gap-3" aria-busy={!ready || undefined}>
        {MILESTONES.map((m) => {
          // While the saved data loads: a neutral tile, never the locked look (QA L1).
          if (!ready)
            return (
              <span key={m.key} data-extra-loading={m.key} className="flex min-h-[108px] flex-col items-center gap-1 rounded-md border-[1.5px] border-line-strong px-0.5 pb-1.5 pt-2 text-center">
                <span className="block size-14 rounded-full bg-surface-sunken" />
                <span className="text-[13px] font-bold leading-tight">{m.extra}</span>
              </span>
            );
          const got = extraUnlocked(r, m.key);
          const on = got && !!wear && isWorn(wear, m.key);
          if (!got)
            return (
              <button
                key={m.key}
                type="button"
                data-extra-tile={m.key}
                aria-disabled="true"
                aria-label={`${m.extra}. Locked. Reach ${m.xp} XP.`}
                className="flex min-h-[108px] cursor-default flex-col items-center gap-1 rounded-md border-[1.5px] border-dashed border-line-strong bg-surface-sunken px-0.5 pb-1.5 pt-2 text-center"
              >
                <AvatarWithExtras avatar={avatar} worn={oneExtra(m.key)} size={56} locked />
                <span className="text-[13px] font-bold leading-tight text-ink-faint">{m.extra}</span>
                <span className="text-[13px] leading-tight text-ink-faint">
                  <Lock aria-hidden="true" className="mr-0.5 inline size-3.5 align-[-2px]" />
                  Reach {m.xp} XP
                </span>
              </button>
            );
          return (
            <button
              key={m.key}
              type="button"
              data-extra-tile={m.key}
              aria-pressed={on}
              aria-label={m.extra}
              disabled={!ready}
              onClick={() => saveWear(toggleExtra(readCurrentWear(), m.key))}
              className={cn(
                "relative flex min-h-[108px] flex-col items-center gap-1 rounded-md px-0.5 pb-1.5 pt-2 text-center hover:bg-surface-raised",
                on ? "border-2 border-primary bg-brand-soft hover:bg-brand-soft" : "border-[1.5px] border-line-strong"
              )}
            >
              {on && (
                <span aria-hidden="true" className="absolute right-1 top-1 flex size-[18px] items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Check className="size-3" strokeWidth={3.5} />
                </span>
              )}
              <AvatarWithExtras avatar={avatar} worn={oneExtra(m.key)} size={56} />
              <span className="text-[13px] font-bold leading-tight">{m.extra}</span>
              <span className="text-[13px] leading-tight text-muted-foreground">{on ? "On" : "Off"}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Title (Brief #28): a skill name only the learner sees. Native radios; locked ones are disabled and say what to do. */
function TitlePicker() {
  const r = useRewards();
  const wear = useWear();
  const done = useDoneLessons();
  const ready = r !== null && wear !== null && done !== null;
  const current = shownWear(wear ?? {}, r).title;
  const row = "flex min-h-11 items-start gap-3 border-t border-border px-1 py-2.5 leading-snug first-of-type:border-t-0";
  const pick = (title: (typeof MILESTONES)[number]["titleKey"] | undefined) => {
    const w = { ...readCurrentWear() };
    if (title) w.title = title;
    else delete w.title;
    saveWear(w);
  };
  return (
    <fieldset className="m-0 flex min-w-0 flex-col border-0 p-0" aria-busy={!ready || undefined}>
      <legend className="font-bold">Title</legend>
      <p className="mb-1 mt-0.5 text-[15px] text-muted-foreground">Only you see it. Pick one, or none.</p>
      <label className={cn(row, "cursor-pointer")}>
        <input type="radio" name="me-title" value="" checked={!current} disabled={!ready} onChange={() => pick(undefined)} className="mt-0.5 size-5 shrink-0 accent-[var(--brand)]" />
        <span className="font-bold">No title</span>
      </label>
      {MILESTONES.map((m) => {
        const st = ready ? titleState(m, r, done ?? []) : null;
        const got = st === "unlocked";
        return (
          <label key={m.titleKey} data-title-row={m.titleKey} className={cn(row, got ? "cursor-pointer" : "cursor-default")}>
            <input
              type="radio"
              name="me-title"
              value={m.titleKey}
              checked={current === m.titleKey}
              disabled={!ready || !got}
              onChange={() => pick(m.titleKey)}
              className="mt-0.5 size-5 shrink-0 accent-[var(--brand)]"
            />
            <span className="flex flex-col">
              {/* While the saved data loads: the name only, no locked hint (QA L1). */}
              <span className={cn("font-bold", st && !got && "text-ink-faint")}>{m.title}</span>
              {st && <span className={cn("text-[15px]", got ? "text-muted-foreground" : "text-ink-faint")}>{titleHint(m, st)}</span>}
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}

/** Reduce motion: on saves "reduce" and calms the whole app; off follows the device. */
function MotionSwitch() {
  const on = useMotionReduced();
  return (
    <div className="flex min-h-12 items-center justify-between gap-3">
      <span className="flex flex-col">
        <span id="me-motion" className="font-bold">Reduce motion</span>
        <span id="me-motion-hint" className="text-sm text-muted-foreground">Fewer moving effects. Off means we follow your device.</span>
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={!!on}
        aria-labelledby="me-motion"
        aria-describedby="me-motion-hint"
        disabled={on === null}
        onClick={() => setMotionReduced(!on)}
        className="relative inline-flex min-h-11 min-w-14 shrink-0 items-center justify-center rounded-pill"
      >
        <span className={cn("relative block h-8 w-[52px] rounded-pill border-[1.5px]", on ? "border-primary bg-primary" : "border-line-strong bg-surface-sunken")}>
          <span className={cn("absolute top-[2.5px] block size-6 rounded-full transition-[left]", on ? "left-[23px] bg-primary-foreground" : "left-[3px] bg-muted-foreground")} />
        </span>
      </button>
    </div>
  );
}

function Rings({ badgeIds, maxXp }: { badgeIds: string[]; maxXp: number }) {
  const r = useRewards();
  const now = useNow();
  const ready = !!r && now !== null;
  const xp = r ? totalPoints(r) : 0;
  const mine = new Set(r ? earnedBadges(r) : []);
  const got = badgeIds.filter((b) => mine.has(b)).length;
  const v = ready ? viewStreak(r.streak ?? EMPTY_STREAK, localIsoDate(new Date(now)), now) : null;
  const days = v?.alive ? v.count : 0;
  return (
    <ul className="grid grid-cols-3 gap-2 text-center">
      <li className="flex flex-col items-center gap-1">
        <ProgressRing value={xp} max={maxXp} tone="xp" size={60}>
          <span className="text-xp">{ready ? xp : "…"}</span>
        </ProgressRing>
        <span className="text-[13px] font-bold">XP</span>
      </li>
      <li className="flex flex-col items-center gap-1">
        <ProgressRing value={Math.min(days, STEADY_WEEK)} max={STEADY_WEEK} tone="streak" size={60}>
          <Flame2 size={20} />
        </ProgressRing>
        <span className="text-[13px] font-bold">{ready ? `${days}-day streak` : "Day streak"}</span>
      </li>
      <li className="flex flex-col items-center gap-1">
        <ProgressRing value={got} max={badgeIds.length} tone="gold" size={60}>
          <span className="text-gold">{ready ? `${got}/${badgeIds.length}` : "…"}</span>
        </ProgressRing>
        <span className="text-[13px] font-bold">
          Badges<span className="sr-only">{ready ? `: ${got} of ${badgeIds.length}` : ""}</span>
        </span>
      </li>
    </ul>
  );
}

function VaultLink({ vaultLessons }: { vaultLessons: number[] }) {
  const done = useDoneLessons();
  const n = done ? vaultLessons.filter((l) => done.includes(l)).length : null;
  return (
    <Link href="/vault" className="flex min-h-12 items-center justify-center gap-1.5 rounded-md border-[1.5px] border-line-strong px-2 text-center font-bold text-foreground no-underline hover:bg-surface-raised">
      <BookOpen aria-hidden="true" className="size-4 shrink-0" /> Vault{n !== null && ` · ${n}/${vaultLessons.length}`}
      {n !== null && <span className="sr-only"> words unlocked</span>}
    </Link>
  );
}

/** Replay intro (Brief #27): the welcome steps again, from the top. Nothing saved changes until the end. */
function ReplayIntro() {
  return (
    <div className="mt-1 flex flex-col gap-1.5 border-t pt-3.5">
      <button
        type="button"
        onClick={() => {
          resetIntroDraft();
          startReplay();
          window.scrollTo(0, 0);
        }}
        className="inline-flex min-h-12 items-center gap-2 self-start rounded-md border-[1.5px] border-line-strong px-5 font-bold hover:bg-surface-raised"
      >
        <RotateCcw aria-hidden="true" className="size-[18px]" /> Replay intro
      </button>
      <p className="text-[15px] text-muted-foreground">See the welcome steps again. Your progress stays as it is.</p>
    </div>
  );
}

function AgeRow() {
  const status = useAgeStatus();
  // Saved = any answer, including an old "18+" (shown as "Not set", so the learner can pick a range).
  const known = status !== "unknown" && status !== "ask";
  return (
    <div className="flex min-h-12 items-center justify-between gap-3">
      <span className="flex flex-col">
        <span className="font-bold">Age range</span>
        <span className="text-muted-foreground">{(known && ageLabel(status)) || "Not set"}</span>
      </span>
      {known && (
        <button
          type="button"
          onClick={() => {
            changeAge();
            window.scrollTo(0, 0);
          }}
          className="inline-flex min-h-11 items-center rounded-md border-[1.5px] border-line-strong px-4 font-bold hover:bg-surface-raised"
        >
          Change<span className="sr-only"> my age range</span>
        </button>
      )}
    </div>
  );
}
