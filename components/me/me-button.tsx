"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AvatarWithExtras } from "@/components/me/avatar-extras";
import { useProfile } from "@/components/me/profile-client";
import { useWear } from "@/components/me/wear-client";
import { useRewards } from "@/lib/rewards-client";
import { shownWear } from "@/lib/milestones";
import { cn } from "@/lib/utils";

/**
 * Header: the round Me button (44px) that opens /me. Shows the picked avatar (or a person outline) at
 * 40px with the extras the learner wears, and the plain default ring (never the Orbit frame: Brief #28,
 * Decision 4). On /me the only marker is the outer outline.
 */
export function MeButton() {
  const profile = useProfile();
  const worn = shownWear(useWear() ?? {}, useRewards());
  const here = usePathname() === "/me";
  const name = profile?.nickname;
  return (
    <Link
      href="/me"
      aria-label={name ? `Me: ${name}` : "Me"}
      aria-current={here ? "page" : undefined}
      className={cn("flex size-11 shrink-0 items-center justify-center rounded-full", here && "shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--brand)]")}
    >
      <AvatarWithExtras avatar={profile?.avatar} worn={worn} size={40} />
    </Link>
  );
}

/** Home: "Hi, Nova" above the headline, only when a nickname is saved. */
export function HomeGreeting() {
  const name = useProfile()?.nickname;
  if (!name) return null;
  return <p className="mb-1 font-display text-xl font-bold text-brand-ink">Hi, {name}</p>;
}
